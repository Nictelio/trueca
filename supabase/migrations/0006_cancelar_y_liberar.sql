-- 0006 · Cancelar un intercambio confirmado (reglas de cancelacion.ts) y tarea automática
-- que avanza los estados y paga a los anfitriones 48 h después de la llegada.

-- Corrección: las comprobaciones del libro de puntos (operación cuadrada y saldo no negativo)
-- se ejecutaban con los permisos del socio, que solo ve sus propios movimientos. Ahora ven todo.
alter function public.comprobar_operacion_cuadrada() security definer set search_path = public;
alter function public.comprobar_saldo_no_negativo() security definer set search_path = public;

-- ---------------------------------------------------------------------------
-- Registro de cancelaciones: una fila por estancia afectada.
-- ---------------------------------------------------------------------------
create table public.cancelaciones (
  id uuid primary key default gen_random_uuid(),
  intercambio_id uuid not null references public.intercambios (id) on delete cascade,
  estancia_id uuid not null references public.estancias (id) on delete cascade,
  cancelada_por uuid not null references public.perfiles (id),
  rol text not null check (rol in ('huesped', 'anfitrion')),
  dias_antes int not null,
  motivo text not null default '' check (length(motivo) <= 1000),
  fuerza_mayor text not null default 'no' check (fuerza_mayor in ('no', 'pendiente', 'aprobada', 'denegada')),
  devueltos int not null default 0,
  compensacion int not null default 0,
  retirados int not null default 0,
  consta_en_perfil boolean not null default false,
  suspension boolean not null default false,
  revisada_por uuid references public.perfiles (id),
  creada_en timestamptz not null default now()
);
create index cancelaciones_perfil_idx on public.cancelaciones (cancelada_por, creada_en);
alter table public.cancelaciones enable row level security;
create policy "cancelaciones propias" on public.cancelaciones for select
  using (cancelada_por = auth.uid()
         or exists (select 1 from public.estancias e where e.id = estancia_id and e.huesped_id = auth.uid())
         or public.es_revisor());
grant select on public.cancelaciones to authenticated;

-- Copia de cancelarEstancia (src/lib/points/cancelacion.ts). Si cambia una, hay que cambiar la otra.
create function public.reglas_cancelacion(p_rol text, p_puntos int, p_dias int, p_previas_anfitrion int,
  out devueltos int, out compensacion int, out retirados int,
  out consta boolean, out dias_baja int, out suspension boolean)
language plpgsql immutable as $$
begin
  devueltos := p_puntos; compensacion := 0; retirados := 0; consta := false; dias_baja := 0; suspension := false;
  if p_rol = 'huesped' then
    if p_dias > 30 then return; end if;
    if p_dias >= 8 then
      devueltos := floor(p_puntos / 2.0)::int;
      retirados := p_puntos - devueltos;
      return;
    end if;
    devueltos := 0; retirados := p_puntos; consta := true;
    return;
  end if;
  -- Cancela el anfitrión: el huésped recupera todo más un 20 % que emite la plataforma.
  compensacion := round(p_puntos * 0.2)::int;
  consta := not (p_dias > 30 and p_previas_anfitrion = 0);
  dias_baja := case when p_dias <= 30 then 90 else 0 end;
  suspension := p_previas_anfitrion + 1 >= 3;
end $$;

-- Mueve puntos entre cuentas con un asiento cuadrado.
create function public.asiento(p_desde uuid, p_hacia uuid, p_importe int, p_concepto text, p_estancia uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_op uuid := gen_random_uuid();
begin
  if p_importe <= 0 then return; end if;
  insert into movimientos_puntos (operacion, cuenta_id, importe, concepto, estancia_id) values
    (v_op, p_desde, -p_importe, p_concepto, p_estancia),
    (v_op, p_hacia, p_importe, p_concepto, p_estancia);
end $$;

create function public.cuenta_de(p_perfil uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select id from cuentas_puntos where perfil_id = p_perfil;
$$;
create function public.cuenta_sistema(p_nombre text) returns uuid
language sql stable security definer set search_path = public as $$
  select id from cuentas_puntos where sistema = p_nombre;
$$;

-- ---------------------------------------------------------------------------
-- Cancelar. Solo antes de la primera llegada; después, por soporte.
-- Si alega fuerza mayor se aplican las reglas normales y queda pendiente de revisión:
-- si el equipo la aprueba, se devuelve lo retirado y se quita la marca.
-- ---------------------------------------------------------------------------
create function public.cancelar_intercambio(p_intercambio uuid, p_motivo text, p_fuerza_mayor boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  i record;
  e record;
  r record;
  v_yo uuid := auth.uid();
  v_rol text;
  v_dias int;
  v_retenidos int;
  v_previas int;
  v_resumen text := '';
  v_nombre text;
begin
  select * into i from intercambios where id = p_intercambio for update;
  if i is null or i.estado <> 'confirmado' then raise exception 'Solo se puede cancelar un intercambio confirmado que aún no ha empezado'; end if;
  perform public.otro_participante(i.conversacion_id);
  if exists (select 1 from estancias where intercambio_id = p_intercambio and llegada <= current_date) then
    raise exception 'La estancia ya ha empezado: escribe a soporte para cualquier incidencia';
  end if;
  if p_fuerza_mayor and length(coalesce(trim(p_motivo), '')) < 10 then
    raise exception 'Explica brevemente el motivo de fuerza mayor';
  end if;

  select count(*) into v_previas from cancelaciones
    where cancelada_por = v_yo and rol = 'anfitrion' and creada_en > now() - interval '12 months'
      and fuerza_mayor <> 'aprobada';
  select coalesce(nombre, 'Socio') into v_nombre from perfiles where id = v_yo;

  for e in select es.*, ca.propietario_id from estancias es join casas ca on ca.id = es.casa_id
           where es.intercambio_id = p_intercambio loop
    v_rol := case when e.huesped_id = v_yo then 'huesped' when e.propietario_id = v_yo then 'anfitrion' end;
    if v_rol is null then continue; end if;
    v_dias := e.llegada - current_date;
    -- Lo que hay realmente apartado para esta estancia (reservado y aún no liberado).
    select coalesce(sum(case when concepto = 'reserva' then importe else 0 end), 0) into v_retenidos
      from movimientos_puntos where estancia_id = e.id and cuenta_id = public.cuenta_sistema('retencion');
    select * into r from public.reglas_cancelacion(v_rol, v_retenidos, v_dias, v_previas);

    perform public.asiento(public.cuenta_sistema('retencion'), public.cuenta_de(e.huesped_id), r.devueltos, 'cancelacion_devolucion', e.id);
    perform public.asiento(public.cuenta_sistema('retencion'), public.cuenta_sistema('retirada'), r.retirados, 'cancelacion_retirada', e.id);
    perform public.asiento(public.cuenta_sistema('emision'), public.cuenta_de(e.huesped_id), r.compensacion, 'compensacion_anfitrion', e.id);
    if r.dias_baja > 0 then
      update casas set baja_busqueda_hasta = greatest(coalesce(baja_busqueda_hasta, now()), now() + make_interval(days => r.dias_baja))
        where id = e.casa_id;
    end if;
    insert into cancelaciones (intercambio_id, estancia_id, cancelada_por, rol, dias_antes, motivo, fuerza_mayor,
                               devueltos, compensacion, retirados, consta_en_perfil, suspension)
      values (p_intercambio, e.id, v_yo, v_rol, v_dias, coalesce(p_motivo, ''),
              case when p_fuerza_mayor then 'pendiente' else 'no' end,
              r.devueltos, r.compensacion, r.retirados, r.consta, r.suspension);
    if v_retenidos > 0 or r.compensacion > 0 then
      v_resumen := v_resumen || format(' Estancia en %s: vuelven %s pts al huésped%s%s.',
        (select titulo from casas where id = e.casa_id), r.devueltos + r.compensacion,
        case when r.compensacion > 0 then format(' (incluye %s de compensación)', r.compensacion) else '' end,
        case when r.retirados > 0 then format(', %s pts se retiran', r.retirados) else '' end);
    end if;
  end loop;

  update intercambios set estado = 'cancelado' where id = p_intercambio;
  perform public.mensaje_sistema(i.conversacion_id, format('%s ha cancelado el intercambio.%s%s',
    v_nombre, v_resumen,
    case when p_fuerza_mayor then ' Ha alegado fuerza mayor: el equipo lo revisará.' else '' end));
end $$;

-- El equipo resuelve una fuerza mayor: si la aprueba, devuelve lo retirado y quita la marca.
create function public.resolver_fuerza_mayor(p_intercambio uuid, p_aprobar boolean) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if not public.es_revisor() then raise exception 'Solo el equipo de revisión'; end if;
  for c in select * from cancelaciones where intercambio_id = p_intercambio and fuerza_mayor = 'pendiente' for update loop
    if p_aprobar then
      perform public.asiento(public.cuenta_sistema('retirada'), public.cuenta_de(
        (select huesped_id from estancias where id = c.estancia_id)), c.retirados, 'cancelacion_devolucion', c.estancia_id);
      update casas set baja_busqueda_hasta = null
        where id = (select casa_id from estancias where id = c.estancia_id) and c.rol = 'anfitrion';
      update cancelaciones set fuerza_mayor = 'aprobada', consta_en_perfil = false, suspension = false,
        devueltos = devueltos + retirados, retirados = 0, revisada_por = auth.uid() where id = c.id;
    else
      update cancelaciones set fuerza_mayor = 'denegada', revisada_por = auth.uid() where id = c.id;
    end if;
  end loop;
end $$;

-- Lista para el panel de revisión.
create function public.fuerza_mayor_pendiente() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'creada_en'), '[]'::jsonb) from (
    select jsonb_build_object('intercambio_id', c.intercambio_id, 'motivo', max(c.motivo),
      'quien', max(coalesce(p.nombre, 'Socio')), 'creada_en', min(c.creada_en),
      'retirados', sum(c.retirados), 'dias_antes', min(c.dias_antes)) as x
    from cancelaciones c join perfiles p on p.id = c.cancelada_por
    where c.fuerza_mayor = 'pendiente' and public.es_revisor()
    group by c.intercambio_id
  ) t;
$$;

-- ---------------------------------------------------------------------------
-- Tarea periódica: caduca propuestas, avanza estados y paga a los anfitriones.
-- ---------------------------------------------------------------------------
create function public.tarea_periodica() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_caducadas int; v_en_curso int; v_completados int; v_liberadas int;
begin
  update intercambios set estado = 'caducado' where estado = 'propuesto' and caduca_en < now();
  get diagnostics v_caducadas = row_count;
  update intercambios i set estado = 'en_curso'
    where estado = 'confirmado' and (select min(llegada) from estancias where intercambio_id = i.id) <= current_date;
  get diagnostics v_en_curso = row_count;
  update intercambios i set estado = 'completado'
    where estado = 'en_curso' and (select max(salida) from estancias where intercambio_id = i.id) <= current_date;
  get diagnostics v_completados = row_count;
  v_liberadas := public.liberar_retenciones();
  return jsonb_build_object('caducadas', v_caducadas, 'en_curso', v_en_curso,
                            'completados', v_completados, 'liberadas', v_liberadas);
end $$;

revoke execute on function public.reglas_cancelacion(text, int, int, int), public.asiento(uuid, uuid, int, text, uuid),
  public.cuenta_de(uuid), public.cuenta_sistema(text), public.tarea_periodica() from public, anon, authenticated;
grant execute on function public.tarea_periodica() to service_role;
revoke execute on function public.cancelar_intercambio(uuid, text, boolean), public.resolver_fuerza_mayor(uuid, boolean),
  public.fuerza_mayor_pendiente() from public, anon;
grant execute on function public.cancelar_intercambio(uuid, text, boolean), public.resolver_fuerza_mayor(uuid, boolean),
  public.fuerza_mayor_pendiente() to authenticated;

-- Programarla cada hora con pg_cron (incluido en Supabase).
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('trueca-tarea-periodica', '7 * * * *', $$select public.tarea_periodica()$$);
