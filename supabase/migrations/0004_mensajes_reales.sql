-- 0004 · Mensajes reales, filtro de datos de contacto, dirección exacta tras confirmar
-- y saldo de puntos que nunca puede quedar en negativo.

-- ---------------------------------------------------------------------------
-- Dirección exacta: tabla aparte, solo la ve el propietario y, tras confirmar
-- el intercambio, el huésped de esa casa.
-- ---------------------------------------------------------------------------
create table public.direcciones_casa (
  casa_id uuid primary key references public.casas (id) on delete cascade,
  direccion text not null check (length(direccion) between 5 and 300),
  indicaciones text not null default '' check (length(indicaciones) <= 1000)
);
alter table public.direcciones_casa enable row level security;

create function public.intercambio_confirmado_con_casa(p_casa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from estancias e join intercambios i on i.id = e.intercambio_id
    where e.casa_id = p_casa and e.huesped_id = auth.uid()
      and i.estado in ('confirmado', 'en_curso', 'completado')
      and e.salida >= current_date - 7
  );
$$;

create policy "direccion del propietario" on public.direcciones_casa for all
  using (exists (select 1 from casas c where c.id = casa_id and c.propietario_id = auth.uid()))
  with check (exists (select 1 from casas c where c.id = casa_id and c.propietario_id = auth.uid()));
create policy "direccion del huesped confirmado" on public.direcciones_casa for select
  using (public.intercambio_confirmado_con_casa(casa_id));

grant select, insert, update, delete on public.direcciones_casa to authenticated;

-- ---------------------------------------------------------------------------
-- Conversaciones: se abren desde la ficha de una casa.
-- ---------------------------------------------------------------------------
alter table public.conversaciones add column creada_por uuid references public.perfiles (id);
create unique index conversaciones_casa_uq on public.conversaciones (casa_id, creada_por)
  where intercambio_id is null;

create function public.iniciar_conversacion(p_casa uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_yo uuid := auth.uid();
  v_dueno uuid;
  v_conv uuid;
begin
  if v_yo is null then raise exception 'Tienes que entrar para escribir'; end if;
  select propietario_id into v_dueno from casas where id = p_casa and estado = 'publicada';
  if v_dueno is null then raise exception 'Esa casa no está publicada'; end if;
  if v_dueno = v_yo then raise exception 'Es tu propia casa'; end if;

  select id into v_conv from conversaciones
    where casa_id = p_casa and creada_por = v_yo and intercambio_id is null;
  if v_conv is null then
    insert into conversaciones (casa_id, creada_por) values (p_casa, v_yo) returning id into v_conv;
    insert into participantes (conversacion_id, perfil_id) values (v_conv, v_yo), (v_conv, v_dueno);
  end if;
  return v_conv;
end $$;

-- Lista de mis conversaciones con el nombre de la otra persona y el último mensaje.
create function public.mis_conversaciones()
returns table (id uuid, casa_id uuid, casa_titulo text, casa_municipio text,
               otro_id uuid, otro_nombre text, ultimo_texto text, ultimo_en timestamptz,
               confirmada boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.casa_id, ca.titulo, ca.municipio, o.perfil_id, coalesce(p.nombre, 'Socio'),
         m.texto, coalesce(m.creado_en, c.creada_en),
         coalesce(i.estado in ('confirmado', 'en_curso', 'completado'), false)
  from conversaciones c
  join participantes yo on yo.conversacion_id = c.id and yo.perfil_id = auth.uid()
  left join participantes o on o.conversacion_id = c.id and o.perfil_id <> auth.uid()
  left join perfiles p on p.id = o.perfil_id
  left join casas ca on ca.id = c.casa_id
  left join intercambios i on i.id = c.intercambio_id
  left join lateral (select texto, creado_en from mensajes where conversacion_id = c.id
                     order by id desc limit 1) m on true
  order by coalesce(m.creado_en, c.creada_en) desc;
$$;

-- ---------------------------------------------------------------------------
-- Filtro de datos de contacto: hasta que el intercambio está confirmado se
-- ocultan correos, teléfonos y enlaces. El texto original no se guarda.
-- ---------------------------------------------------------------------------
alter table public.mensajes add column filtrado boolean not null default false;

create function public.ocultar_contacto(p_texto text) returns text
language sql immutable as $$
  select regexp_replace(
           regexp_replace(
             regexp_replace(p_texto,
               '[A-Za-z0-9._%+-]+\s*(@|\(at\)|\[at\]| arroba )\s*[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[contacto oculto]', 'gi'),
             '(https?://|www\.)\S+', '[enlace oculto]', 'gi'),
           '\+?\d([\s.-]?\d){8,}', '[teléfono oculto]', 'g');
$$;

create function public.filtrar_mensaje() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_confirmada boolean;
  v_limpio text;
begin
  select coalesce(i.estado in ('confirmado', 'en_curso', 'completado'), false) into v_confirmada
    from conversaciones c left join intercambios i on i.id = c.intercambio_id
    where c.id = new.conversacion_id;
  if not coalesce(v_confirmada, false) then
    v_limpio := public.ocultar_contacto(new.texto);
    if v_limpio <> new.texto then
      new.texto := v_limpio;
      new.filtrado := true;
    end if;
  end if;
  new.creado_en := now();
  return new;
end $$;

create trigger mensajes_filtro before insert on public.mensajes
  for each row execute function public.filtrar_mensaje();

-- ---------------------------------------------------------------------------
-- Puntos: ningún socio puede quedar en negativo.
-- ---------------------------------------------------------------------------
create function public.comprobar_saldo_no_negativo() returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.cuentas_puntos where id = new.cuenta_id and perfil_id is not null)
     and (select coalesce(sum(importe), 0) from public.movimientos_puntos where cuenta_id = new.cuenta_id) < 0 then
    raise exception 'saldo_insuficiente';
  end if;
  return null;
end $$;
create constraint trigger saldo_no_negativo
  after insert on public.movimientos_puntos
  deferrable initially deferred
  for each row execute function public.comprobar_saldo_no_negativo();

-- Mi saldo disponible (lo retenido ya no está en mi cuenta).
create function public.mi_saldo() returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(m.importe), 0)::int
  from cuentas_puntos c left join movimientos_puntos m on m.cuenta_id = c.id
  where c.perfil_id = auth.uid();
$$;

-- Al confirmar una estancia: los puntos del huésped pasan a la cuenta de retención.
-- Si no le llegan, falla con 'saldo_insuficiente' y no se confirma nada.
create function public.retener_puntos(p_estancia uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  e record;
  v_cuenta uuid;
  v_retencion uuid;
  v_op uuid := gen_random_uuid();
begin
  select * into e from estancias where id = p_estancia;
  if e is null then raise exception 'Estancia no encontrada'; end if;
  if e.puntos_huesped <= 0 then return; end if;
  if exists (select 1 from movimientos_puntos where estancia_id = p_estancia and concepto = 'reserva') then
    return; -- ya retenidos
  end if;
  select id into v_cuenta from cuentas_puntos where perfil_id = e.huesped_id;
  select id into v_retencion from cuentas_puntos where sistema = 'retencion';
  if (select coalesce(sum(importe), 0) from movimientos_puntos where cuenta_id = v_cuenta) < e.puntos_huesped then
    raise exception 'saldo_insuficiente';
  end if;
  insert into movimientos_puntos (operacion, cuenta_id, importe, concepto, estancia_id) values
    (v_op, v_cuenta, -e.puntos_huesped, 'reserva', p_estancia),
    (v_op, v_retencion, e.puntos_huesped, 'reserva', p_estancia);
end $$;

-- 48 h después de la llegada sin incidencia grave, los puntos retenidos van al anfitrión
-- (y el bonus, si lo hay, lo emite la plataforma). Se puede lanzar tantas veces como se quiera.
create function public.liberar_retenciones() returns int
language plpgsql security definer set search_path = public as $$
declare
  e record;
  v_n int := 0;
  v_retencion uuid;
  v_emision uuid;
  v_anfitrion uuid;
  v_op uuid;
begin
  select id into v_retencion from cuentas_puntos where sistema = 'retencion';
  select id into v_emision from cuentas_puntos where sistema = 'emision';
  for e in
    select es.*, ca.propietario_id from estancias es
    join casas ca on ca.id = es.casa_id
    join intercambios i on i.id = es.intercambio_id
    where i.estado in ('confirmado', 'en_curso', 'completado')
      and not es.incidencia_grave
      and es.llegada + 2 <= current_date
      and exists (select 1 from movimientos_puntos where estancia_id = es.id and concepto = 'reserva')
      and not exists (select 1 from movimientos_puntos where estancia_id = es.id and concepto = 'liberacion')
  loop
    v_op := gen_random_uuid();
    select id into v_anfitrion from cuentas_puntos where perfil_id = e.propietario_id;
    insert into movimientos_puntos (operacion, cuenta_id, importe, concepto, estancia_id) values
      (v_op, v_retencion, -e.puntos_huesped, 'liberacion', e.id),
      (v_op, v_anfitrion, e.puntos_huesped, 'liberacion', e.id);
    if e.puntos_anfitrion > e.puntos_huesped then
      insert into movimientos_puntos (operacion, cuenta_id, importe, concepto, estancia_id) values
        (v_op, v_emision, -(e.puntos_anfitrion - e.puntos_huesped), 'bonus', e.id),
        (v_op, v_anfitrion, e.puntos_anfitrion - e.puntos_huesped, 'bonus', e.id);
    end if;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

revoke execute on function public.retener_puntos(uuid), public.liberar_retenciones() from public, anon, authenticated;
grant execute on function public.retener_puntos(uuid), public.liberar_retenciones() to service_role;
revoke execute on function public.ocultar_contacto(text), public.filtrar_mensaje(),
  public.comprobar_saldo_no_negativo() from public, anon;
grant execute on function public.iniciar_conversacion(uuid), public.mis_conversaciones(),
  public.mi_saldo(), public.intercambio_confirmado_con_casa(uuid) to authenticated;
revoke execute on function public.iniciar_conversacion(uuid), public.mis_conversaciones(),
  public.mi_saldo(), public.intercambio_confirmado_con_casa(uuid) from public, anon;
