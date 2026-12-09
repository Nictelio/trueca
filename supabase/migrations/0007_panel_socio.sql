-- 0007 · Panel del socio: editar casa, bienvenida de 150 puntos, movimientos e intercambios.

-- ---------------------------------------------------------------------------
-- Editar una casa. Si cambia algo que afecta al valor en puntos o a la ubicación,
-- vuelve a revisión. Una casa rechazada se reenvía a revisión al editarla.
-- ---------------------------------------------------------------------------
create function public.editar_casa(
  p_casa uuid, p_titulo text, p_descripcion text, p_municipio text, p_provincia text, p_region text,
  p_plazas int, p_tipo text, p_zona text, p_extras text[], p_modos text[])
returns text language plpgsql security definer set search_path = public as $$
declare
  c record;
  v_sensible boolean;
  v_estado text;
begin
  select * into c from casas where id = p_casa and propietario_id = auth.uid() for update;
  if c is null then raise exception 'Esta casa no es tuya'; end if;
  if length(trim(coalesce(p_titulo, ''))) = 0 or length(trim(coalesce(p_municipio, ''))) = 0
     or length(trim(coalesce(p_provincia, ''))) = 0 then
    raise exception 'Faltan el título, el municipio o la provincia';
  end if;
  if coalesce(array_length(p_modos, 1), 0) = 0 then raise exception 'Elige al menos un modo de intercambio'; end if;

  v_sensible := c.municipio is distinct from trim(p_municipio) or c.provincia is distinct from trim(p_provincia)
    or c.plazas is distinct from p_plazas or c.tipo::text is distinct from p_tipo or c.zona::text is distinct from p_zona
    or (select coalesce(array_agg(x order by x), '{}') from unnest(c.extras) x)
       is distinct from (select coalesce(array_agg(x order by x), '{}') from unnest(p_extras) x);
  v_estado := case
    when c.estado = 'rechazada' then 'en_revision'
    when c.estado = 'publicada' and v_sensible then 'en_revision'
    else c.estado end;

  update casas set
    titulo = trim(p_titulo), descripcion = trim(coalesce(p_descripcion, '')),
    municipio = trim(p_municipio), provincia = trim(p_provincia), region = p_region,
    plazas = p_plazas, tipo = p_tipo::tipo_casa, zona = p_zona::zona_casa,
    extras = coalesce(p_extras, '{}'), modos = p_modos::modo_intercambio[],
    estado = v_estado,
    motivo_rechazo = case when v_estado = 'en_revision' then null else motivo_rechazo end
  where id = p_casa;
  return v_estado;
end $$;

-- ---------------------------------------------------------------------------
-- 150 puntos de bienvenida cuando el equipo aprueba la primera casa del socio
-- (para eso ya tiene la identidad verificada). Solo una vez por socio.
-- ---------------------------------------------------------------------------
create function public.dar_bienvenida(p_perfil uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_cuenta uuid := public.cuenta_de(p_perfil);
begin
  if v_cuenta is null then return; end if;
  if exists (select 1 from movimientos_puntos where cuenta_id = v_cuenta and concepto = 'bienvenida') then return; end if;
  perform public.asiento(public.cuenta_sistema('emision'), v_cuenta, 150, 'bienvenida', null);
end $$;

create function public.bienvenida_al_publicar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.estado = 'publicada' and old.estado is distinct from 'publicada' and new.vivienda_verificada_en is not null then
    perform public.dar_bienvenida(new.propietario_id);
  end if;
  return null;
end $$;
create trigger casas_bienvenida after update of estado on public.casas
  for each row execute function public.bienvenida_al_publicar();

-- Quien ya tenga una casa publicada antes de esta migración, también la recibe.
select public.dar_bienvenida(propietario_id)
from (select distinct propietario_id from public.casas where estado = 'publicada' and vivienda_verificada_en is not null) t;

-- ---------------------------------------------------------------------------
-- Lecturas para el panel
-- ---------------------------------------------------------------------------
create function public.mis_movimientos() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'importe', m.importe, 'concepto', m.concepto, 'creado_en', m.creado_en,
    'casa', ca.titulo, 'llegada', e.llegada, 'soy_huesped', e.huesped_id = auth.uid()
  ) order by m.id desc), '[]'::jsonb)
  from movimientos_puntos m
  join cuentas_puntos c on c.id = m.cuenta_id and c.perfil_id = auth.uid()
  left join estancias e on e.id = m.estancia_id
  left join casas ca on ca.id = e.casa_id;
$$;

create function public.mis_intercambios() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'modo', i.modo, 'estado', i.estado, 'conversacion_id', i.conversacion_id,
    'otro', (select coalesce(p.nombre, 'Socio') from participantes pa join perfiles p on p.id = pa.perfil_id
             where pa.conversacion_id = i.conversacion_id and pa.perfil_id <> auth.uid() limit 1),
    'estancias', (select jsonb_agg(jsonb_build_object(
        'huesped_id', e.huesped_id, 'casa', ca.titulo, 'municipio', ca.municipio,
        'llegada', e.llegada, 'salida', e.salida, 'puntos_huesped', e.puntos_huesped,
        'puntos_anfitrion', e.puntos_anfitrion) order by e.llegada)
      from estancias e join casas ca on ca.id = e.casa_id where e.intercambio_id = i.id)
  ) order by (select min(llegada) from estancias where intercambio_id = i.id) desc), '[]'::jsonb)
  from intercambios i
  where i.estado in ('confirmado', 'en_curso', 'completado', 'cancelado')
    and exists (select 1 from estancias e join casas ca on ca.id = e.casa_id
                where e.intercambio_id = i.id and (e.huesped_id = auth.uid() or ca.propietario_id = auth.uid()));
$$;

revoke execute on function public.dar_bienvenida(uuid), public.bienvenida_al_publicar() from public, anon, authenticated;
revoke execute on function public.editar_casa(uuid, text, text, text, text, text, int, text, text, text[], text[]),
  public.mis_movimientos(), public.mis_intercambios() from public, anon;
grant execute on function public.editar_casa(uuid, text, text, text, text, text, int, text, text, text[], text[]),
  public.mis_movimientos(), public.mis_intercambios() to authenticated;
