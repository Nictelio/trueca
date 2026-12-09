-- 0005 · Proponer, aceptar y confirmar intercambios desde el chat.
-- El valor en puntos lo calcula la base de datos con la misma fórmula que src/lib/points/formula.ts,
-- para que nadie pueda proponer una cifra inventada.

alter table public.intercambios add column conversacion_id uuid references public.conversaciones (id) on delete set null;
alter table public.intercambios add column propuesto_por uuid references public.perfiles (id);
alter table public.intercambios add column confirmado_en timestamptz;
create index intercambios_conversacion_idx on public.intercambios (conversacion_id);
-- Solo una propuesta pendiente por conversación.
create unique index intercambios_una_pendiente on public.intercambios (conversacion_id) where estado = 'propuesto';

-- ---------------------------------------------------------------------------
-- Fórmula (copia de formula.ts: valorNoche). Si cambia una, hay que cambiar la otra.
-- ---------------------------------------------------------------------------
create function public.valor_noche(p_casa uuid, p_temporada text, p_con_bonus boolean,
  out huesped int, out anfitrion int)
language plpgsql stable security definer set search_path = public as $$
declare
  c record;
  v_media numeric;
  v_base numeric;
  v_extras numeric;
  v_valor numeric;
  v_bonus numeric := 0;
begin
  select * into c from casas where id = p_casa;
  if c is null then raise exception 'Casa no encontrada'; end if;
  select media into v_media from medias_casa where casa_id = p_casa;

  v_base := 15 + 10 * least(10, greatest(1, c.plazas));
  select 1 + coalesce(sum(case e when 'piscina' then 0.10 when 'jardin' then 0.05
                                  when 'parking' then 0.03 when 'vistas' then 0.05 else 0 end), 0)
    into v_extras from (select distinct unnest(c.extras) as e) x;

  v_valor := v_base
    * case c.tipo when 'piso' then 1 when 'pueblo' then 1.05 when 'rural' then 1.15 when 'chalet' then 1.2 end
    * v_extras
    * case c.zona when 'muy_demandada' then 1.3 when 'demandada' then 1.15 when 'media' then 1
                  when 'tranquila' then 0.9 when 'poco_conocida' then 0.8 end
    * case p_temporada when 'alta' then 1.25 when 'media' then 1 when 'baja' then 0.8 end
    * case when v_media is null then 1 when v_media >= 4.8 then 1.1 when v_media >= 4.0 then 1 else 0.9 end
    * (1 - least(0.2, greatest(0, c.descuento)));
  if v_valor is null then raise exception 'Temporada no válida'; end if;

  huesped := greatest(5, (floor(v_valor / 5 + 0.5) * 5)::int);
  if p_con_bonus then
    if p_temporada = 'baja' then v_bonus := v_bonus + 0.25; end if;
    if c.poca_oferta then v_bonus := v_bonus + 0.20; end if;
  end if;
  anfitrion := (floor(huesped * (1 + v_bonus) / 5 + 0.5) * 5)::int;
end $$;

-- ---------------------------------------------------------------------------
-- Utilidades internas
-- ---------------------------------------------------------------------------
create function public.mensaje_sistema(p_conv uuid, p_texto text) returns void
language sql security definer set search_path = public as $$
  insert into mensajes (conversacion_id, autor_id, texto) values (p_conv, null, p_texto);
$$;

create function public.comprobar_fechas(p_llegada date, p_salida date) returns void
language plpgsql immutable as $$
begin
  if p_llegada is null or p_salida is null or p_salida <= p_llegada then
    raise exception 'La salida tiene que ser después de la llegada';
  end if;
  if p_salida - p_llegada > 60 then raise exception 'Como máximo 60 noches por estancia'; end if;
end $$;

create function public.otro_participante(p_conv uuid) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare v_otro uuid;
begin
  if not exists (select 1 from participantes where conversacion_id = p_conv and perfil_id = auth.uid()) then
    raise exception 'No participas en esta conversación';
  end if;
  select perfil_id into v_otro from participantes where conversacion_id = p_conv and perfil_id <> auth.uid() limit 1;
  return v_otro;
end $$;

create function public.texto_fecha(d date) returns text language sql immutable as $$
  select to_char(d, 'DD/MM/YYYY');
$$;

-- ---------------------------------------------------------------------------
-- Proponer una estancia con puntos (el huésped propone, el anfitrión acepta).
-- ---------------------------------------------------------------------------
create function public.proponer_estancia(p_conversacion uuid, p_llegada date, p_salida date, p_temporada text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_yo uuid := auth.uid();
  v_otro uuid := public.otro_participante(p_conversacion);
  v_casa uuid;
  v_noches int;
  v_valor record;
  v_int uuid;
begin
  perform public.comprobar_fechas(p_llegada, p_salida);
  if exists (select 1 from intercambios where conversacion_id = p_conversacion and estado = 'propuesto' and caduca_en > now()) then
    raise exception 'Ya hay una propuesta pendiente en esta conversación: retírala o espera la respuesta';
  end if;
  update intercambios set estado = 'caducado' where conversacion_id = p_conversacion and estado = 'propuesto';
  if p_llegada < current_date then raise exception 'La llegada no puede ser en el pasado'; end if;
  select c.id into v_casa from conversaciones cv join casas c on c.id = cv.casa_id
    where cv.id = p_conversacion and c.propietario_id = v_otro and c.estado = 'publicada'
      and 'puntos' = any (c.modos);
  if v_casa is null then raise exception 'Esta casa no acepta estancias con puntos o no es de la otra persona'; end if;

  v_noches := p_salida - p_llegada;
  select * into v_valor from public.valor_noche(v_casa, p_temporada, true);
  if public.mi_saldo() < v_valor.huesped * v_noches then raise exception 'saldo_insuficiente'; end if;

  insert into intercambios (modo, conversacion_id, propuesto_por) values ('puntos', p_conversacion, v_yo)
    returning id into v_int;
  insert into estancias (intercambio_id, huesped_id, casa_id, llegada, salida, temporada,
                         puntos_huesped, puntos_anfitrion, aceptada_por_huesped, desglose)
    values (v_int, v_yo, v_casa, p_llegada, p_salida, p_temporada,
            v_valor.huesped * v_noches, v_valor.anfitrion * v_noches, true,
            jsonb_build_object('huesped_noche', v_valor.huesped, 'anfitrion_noche', v_valor.anfitrion, 'noches', v_noches));
  perform public.mensaje_sistema(p_conversacion, format(
    'Propuesta de estancia con puntos: del %s al %s (%s noche(s), temporada %s). El huésped paga %s pts y el anfitrión recibe %s pts. Caduca en 72 horas.',
    texto_fecha(p_llegada), texto_fecha(p_salida), v_noches, p_temporada,
    v_valor.huesped * v_noches, v_valor.anfitrion * v_noches));
  return v_int;
end $$;

-- ---------------------------------------------------------------------------
-- Proponer un intercambio directo: yo me alojo en su casa y la otra persona en la mía.
-- ---------------------------------------------------------------------------
create function public.proponer_directo(
  p_conversacion uuid,
  p_su_casa uuid, p_mi_llegada date, p_mi_salida date, p_mi_temporada text,
  p_mi_casa uuid, p_su_llegada date, p_su_salida date, p_su_temporada text,
  p_compensar boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_yo uuid := auth.uid();
  v_otro uuid := public.otro_participante(p_conversacion);
  v_valor_mio int;  -- lo que vale mi estancia en su casa
  v_valor_suyo int; -- lo que vale su estancia en la mía
  v_dif int;
  v_int uuid;
  v_paga_yo boolean;
  v_yo_nombre text;
  v_otro_nombre text;
begin
  select coalesce(nombre, 'Socio') into v_yo_nombre from perfiles where id = v_yo;
  select coalesce(nombre, 'Socio') into v_otro_nombre from perfiles where id = v_otro;
  perform public.comprobar_fechas(p_mi_llegada, p_mi_salida);
  if exists (select 1 from intercambios where conversacion_id = p_conversacion and estado = 'propuesto' and caduca_en > now()) then
    raise exception 'Ya hay una propuesta pendiente en esta conversación: retírala o espera la respuesta';
  end if;
  update intercambios set estado = 'caducado' where conversacion_id = p_conversacion and estado = 'propuesto';
  perform public.comprobar_fechas(p_su_llegada, p_su_salida);
  if least(p_mi_llegada, p_su_llegada) < current_date then raise exception 'La llegada no puede ser en el pasado'; end if;
  if not exists (select 1 from casas where id = p_su_casa and propietario_id = v_otro and estado = 'publicada') then
    raise exception 'La casa de destino no es de la otra persona o no está publicada';
  end if;
  if not exists (select 1 from casas where id = p_mi_casa and propietario_id = v_yo and estado = 'publicada') then
    raise exception 'Necesitas una casa publicada para un intercambio directo';
  end if;

  v_valor_mio := (public.valor_noche(p_su_casa, p_mi_temporada, false)).huesped * (p_mi_salida - p_mi_llegada);
  v_valor_suyo := (public.valor_noche(p_mi_casa, p_su_temporada, false)).huesped * (p_su_salida - p_su_llegada);
  v_dif := case when p_compensar then abs(v_valor_mio - v_valor_suyo) else 0 end;
  v_paga_yo := v_valor_mio > v_valor_suyo;
  if v_dif > 0 and v_paga_yo and public.mi_saldo() < v_dif then raise exception 'saldo_insuficiente'; end if;

  insert into intercambios (modo, conversacion_id, propuesto_por, compensar_diferencia)
    values ('directo', p_conversacion, v_yo, p_compensar) returning id into v_int;
  -- Sin bonus: lo que paga uno es exactamente lo que recibe el otro.
  insert into estancias (intercambio_id, huesped_id, casa_id, llegada, salida, temporada,
                         puntos_huesped, puntos_anfitrion, aceptada_por_huesped, aceptada_por_anfitrion, desglose)
  values
    (v_int, v_yo, p_su_casa, p_mi_llegada, p_mi_salida, p_mi_temporada,
     case when v_paga_yo then v_dif else 0 end, case when v_paga_yo then v_dif else 0 end, true, false,
     jsonb_build_object('valor', v_valor_mio)),
    (v_int, v_otro, p_mi_casa, p_su_llegada, p_su_salida, p_su_temporada,
     case when v_paga_yo then 0 else v_dif end, case when v_paga_yo then 0 else v_dif end, false, true,
     jsonb_build_object('valor', v_valor_suyo));

  perform public.mensaje_sistema(p_conversacion, format(
    'Propuesta de intercambio directo: %s se aloja del %s al %s y %s del %s al %s. %s Caduca en 72 horas.',
    v_yo_nombre, texto_fecha(p_mi_llegada), texto_fecha(p_mi_salida),
    v_otro_nombre, texto_fecha(p_su_llegada), texto_fecha(p_su_salida),
    case when v_dif = 0 then 'Sin compensación en puntos.'
         else format('Diferencia: %s pts, la paga %s.', v_dif, case when v_paga_yo then v_yo_nombre else v_otro_nombre end) end));
  return v_int;
end $$;

-- ---------------------------------------------------------------------------
-- Responder a una propuesta
-- ---------------------------------------------------------------------------
create function public.retirar_o_rechazar(p_intercambio uuid) returns void
language plpgsql security definer set search_path = public as $$
declare i record;
begin
  select * into i from intercambios where id = p_intercambio;
  if i is null or i.estado <> 'propuesto' then raise exception 'Esta propuesta ya no está pendiente'; end if;
  perform public.otro_participante(i.conversacion_id); -- comprueba que participo
  update intercambios set estado = 'cancelado' where id = p_intercambio;
  perform public.mensaje_sistema(i.conversacion_id,
    case when i.propuesto_por = auth.uid() then 'Propuesta retirada.' else 'Propuesta rechazada.' end);
end $$;

create function public.aceptar_propuesta(p_intercambio uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  i record;
  e record;
begin
  select * into i from intercambios where id = p_intercambio for update;
  if i is null or i.estado <> 'propuesto' then raise exception 'Esta propuesta ya no está pendiente'; end if;
  perform public.otro_participante(i.conversacion_id);
  if i.propuesto_por = auth.uid() then raise exception 'La tiene que aceptar la otra persona'; end if;
  if i.caduca_en < now() then
    update intercambios set estado = 'caducado' where id = p_intercambio;
    raise exception 'La propuesta ha caducado (72 horas). Pide que te envíen otra.';
  end if;

  for e in select * from estancias where intercambio_id = p_intercambio loop
    if e.llegada < current_date then raise exception 'Las fechas ya han pasado'; end if;
    -- Nadie más puede tener esa casa confirmada en esas fechas.
    if exists (select 1 from estancias o join intercambios oi on oi.id = o.intercambio_id
               where o.casa_id = e.casa_id and o.id <> e.id
                 and oi.estado in ('confirmado', 'en_curso')
                 and daterange(o.llegada, o.salida) && daterange(e.llegada, e.salida)) then
      raise exception 'La casa ya está reservada en esas fechas';
    end if;
    -- Aparta los puntos del huésped. Si no le llegan, falla con saldo_insuficiente y no se confirma nada.
    perform public.retener_puntos(e.id);
  end loop;

  update estancias set aceptada_por_huesped = true, aceptada_por_anfitrion = true where intercambio_id = p_intercambio;
  update intercambios set estado = 'confirmado', confirmado_en = now() where id = p_intercambio;
  perform public.mensaje_sistema(i.conversacion_id,
    'Intercambio confirmado. Ya podéis compartir teléfono y correo, y el huésped ve la dirección exacta. Los puntos quedan apartados hasta 48 horas después de la llegada.');
end $$;

-- ---------------------------------------------------------------------------
-- El chat se "desbloquea" cuando la conversación tiene un intercambio confirmado.
-- ---------------------------------------------------------------------------
create function public.conversacion_confirmada(p_conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from intercambios i
                 where (i.conversacion_id = p_conv or i.id = (select intercambio_id from conversaciones where id = p_conv))
                   and i.estado in ('confirmado', 'en_curso', 'completado'));
$$;

create or replace function public.filtrar_mensaje() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_limpio text;
begin
  if not public.conversacion_confirmada(new.conversacion_id) then
    v_limpio := public.ocultar_contacto(new.texto);
    if v_limpio <> new.texto then
      new.texto := v_limpio;
      new.filtrado := true;
    end if;
  end if;
  new.creado_en := now();
  return new;
end $$;

create or replace function public.mis_conversaciones()
returns table (id uuid, casa_id uuid, casa_titulo text, casa_municipio text,
               otro_id uuid, otro_nombre text, ultimo_texto text, ultimo_en timestamptz,
               confirmada boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.casa_id, ca.titulo, ca.municipio, o.perfil_id, coalesce(p.nombre, 'Socio'),
         m.texto, coalesce(m.creado_en, c.creada_en), public.conversacion_confirmada(c.id)
  from conversaciones c
  join participantes yo on yo.conversacion_id = c.id and yo.perfil_id = auth.uid()
  left join participantes o on o.conversacion_id = c.id and o.perfil_id <> auth.uid()
  left join perfiles p on p.id = o.perfil_id
  left join casas ca on ca.id = c.casa_id
  left join lateral (select texto, creado_en from mensajes where conversacion_id = c.id
                     order by id desc limit 1) m on true
  order by coalesce(m.creado_en, c.creada_en) desc;
$$;

-- Propuestas e intercambios de una conversación, con sus estancias.
create function public.intercambios_conversacion(p_conv uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'modo', i.modo, 'estado', case when i.estado = 'propuesto' and i.caduca_en < now() then 'caducado' else i.estado end,
    'propuesto_por', i.propuesto_por, 'caduca_en', i.caduca_en, 'compensar', i.compensar_diferencia,
    'estancias', (select jsonb_agg(jsonb_build_object(
        'id', e.id, 'huesped_id', e.huesped_id, 'casa_id', e.casa_id, 'casa', ca.titulo, 'municipio', ca.municipio,
        'llegada', e.llegada, 'salida', e.salida, 'temporada', e.temporada,
        'puntos_huesped', e.puntos_huesped, 'puntos_anfitrion', e.puntos_anfitrion) order by e.llegada)
      from estancias e join casas ca on ca.id = e.casa_id where e.intercambio_id = i.id)
  ) order by i.creado_en desc), '[]'::jsonb)
  from intercambios i
  where i.conversacion_id = p_conv
    and exists (select 1 from participantes where conversacion_id = p_conv and perfil_id = auth.uid());
$$;

-- Cuota: ¿tiene el socio una cuota vigente?
create function public.tengo_cuota_vigente() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from cuotas where perfil_id = auth.uid() and estado = 'activa' and vigente_hasta >= current_date);
$$;

revoke execute on function public.valor_noche(uuid, text, boolean), public.mensaje_sistema(uuid, text),
  public.otro_participante(uuid), public.conversacion_confirmada(uuid) from public, anon, authenticated;
revoke execute on function public.proponer_estancia(uuid, date, date, text),
  public.proponer_directo(uuid, uuid, date, date, text, uuid, date, date, text, boolean),
  public.retirar_o_rechazar(uuid), public.aceptar_propuesta(uuid),
  public.intercambios_conversacion(uuid), public.tengo_cuota_vigente() from public, anon;
grant execute on function public.proponer_estancia(uuid, date, date, text),
  public.proponer_directo(uuid, uuid, date, date, text, uuid, date, date, text, boolean),
  public.retirar_o_rechazar(uuid), public.aceptar_propuesta(uuid),
  public.intercambios_conversacion(uuid), public.tengo_cuota_vigente() to authenticated;
