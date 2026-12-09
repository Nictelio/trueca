-- Trueca · reseñas en dos sentidos y calendario de disponibilidad
-- Ejecutar en Supabase (SQL Editor) después de 0002.

-- ---------------------------------------------------------------------------
-- Calendario: cada fila es un periodo libre [desde, hasta) de una casa. Sin solapes.
-- ---------------------------------------------------------------------------
create extension if not exists btree_gist;

alter table public.disponibilidad
  add constraint disponibilidad_sin_solapes
  exclude using gist (casa_id with =, daterange(desde, hasta) with &&);

alter table public.disponibilidad
  add constraint disponibilidad_maximo_un_anio check (hasta - desde <= 366);

-- Solo se ve la disponibilidad de casas publicadas (o las propias).
drop policy "disponibilidad visible" on public.disponibilidad;
create policy "disponibilidad visible" on public.disponibilidad for select
  using (exists (select 1 from public.casas c where c.id = casa_id
                 and (c.estado = 'publicada' or c.propietario_id = auth.uid())));

-- ---------------------------------------------------------------------------
-- Reseñas: solo tras una estancia real, ciegas hasta que escriben los dos o pasan 14 días.
-- ---------------------------------------------------------------------------
create table public.resenas (
  id uuid primary key default gen_random_uuid(),
  estancia_id uuid not null references public.estancias (id) on delete cascade,
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  destinatario_id uuid not null references public.perfiles (id) on delete cascade,
  casa_id uuid not null references public.casas (id) on delete cascade,
  rol_autor text not null check (rol_autor in ('huesped', 'anfitrion')),
  nota_general int not null check (nota_general between 1 and 5),
  -- Apartados del huésped (sobre la casa y el anfitrión)
  nota_limpieza int check (nota_limpieza between 1 and 5),
  nota_fidelidad int check (nota_fidelidad between 1 and 5),
  nota_llegada int check (nota_llegada between 1 and 5),
  -- Apartados del anfitrión (sobre el huésped)
  nota_cuidado int check (nota_cuidado between 1 and 5),
  nota_normas int check (nota_normas between 1 and 5),
  -- Común
  nota_comunicacion int check (nota_comunicacion between 1 and 5),
  texto text not null check (char_length(texto) between 20 and 2000),
  nota_privada text check (char_length(nota_privada) <= 1000), -- solo la ve el equipo
  respuesta text check (char_length(respuesta) <= 1000),
  respondida_en timestamptz,
  oculta boolean not null default false,  -- moderación: insultos o datos personales, nunca por ser negativa
  motivo_ocultacion text,
  creada_en timestamptz not null default now(),
  publicada_en timestamptz,
  unique (estancia_id, autor_id)
);
create index resenas_casa_idx on public.resenas (casa_id);
create index resenas_destinatario_idx on public.resenas (destinatario_id);

alter table public.resenas enable row level security;
-- Cada socio ve lo que ha escrito; el resto se consulta en la vista pública.
create policy "resenas propias" on public.resenas for select using (autor_id = auth.uid() or public.es_revisor());
grant select on public.resenas to authenticated;

-- Publica las reseñas de las estancias que ya cumplen la regla (las dos escritas o 14 días desde la salida).
create function public.publicar_resenas_pendientes() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.resenas r set publicada_en = now()
  from public.estancias e
  where r.estancia_id = e.id and r.publicada_en is null
    and (e.salida + 14 <= current_date
         or (select count(*) from public.resenas r2 where r2.estancia_id = r.estancia_id) >= 2);
  get diagnostics n = row_count;
  return n;
end $$;

create function public.dejar_resena(
  p_estancia uuid, p_general int, p_texto text, p_comunicacion int default null,
  p_limpieza int default null, p_fidelidad int default null, p_llegada int default null,
  p_cuidado int default null, p_normas int default null, p_privada text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  e record;
  v_rol text;
  v_dest uuid;
  v_id uuid;
begin
  select es.*, c.propietario_id, i.estado as estado_intercambio into e
  from public.estancias es
  join public.casas c on c.id = es.casa_id
  join public.intercambios i on i.id = es.intercambio_id
  where es.id = p_estancia;
  if not found then raise exception 'Esa estancia no existe'; end if;
  if e.estado_intercambio in ('cancelado', 'caducado', 'propuesto') then
    raise exception 'Solo se puede reseñar una estancia que se ha realizado';
  end if;
  if e.salida > current_date then raise exception 'Podrás dejar la reseña cuando termine la estancia'; end if;
  if current_date > e.salida + 14 then raise exception 'El plazo para reseñar (14 días) ha terminado'; end if;

  if auth.uid() = e.huesped_id then
    v_rol := 'huesped'; v_dest := e.propietario_id;
  elsif auth.uid() = e.propietario_id then
    v_rol := 'anfitrion'; v_dest := e.huesped_id;
  else
    raise exception 'Solo el huésped y el anfitrión pueden reseñar esta estancia';
  end if;

  insert into public.resenas (estancia_id, autor_id, destinatario_id, casa_id, rol_autor, nota_general, texto,
    nota_comunicacion, nota_limpieza, nota_fidelidad, nota_llegada, nota_cuidado, nota_normas, nota_privada)
  values (p_estancia, auth.uid(), v_dest, e.casa_id, v_rol, p_general, trim(p_texto), p_comunicacion,
    case when v_rol = 'huesped' then p_limpieza end, case when v_rol = 'huesped' then p_fidelidad end,
    case when v_rol = 'huesped' then p_llegada end, case when v_rol = 'anfitrion' then p_cuidado end,
    case when v_rol = 'anfitrion' then p_normas end, nullif(trim(p_privada), ''))
  returning id into v_id;

  perform public.publicar_resenas_pendientes();
  return v_id;
exception when unique_violation then
  raise exception 'Ya has dejado tu reseña de esta estancia';
end $$;

create function public.responder_resena(p_resena uuid, p_texto text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_texto), '') = '' then raise exception 'Escribe tu respuesta'; end if;
  update public.resenas set respuesta = trim(p_texto), respondida_en = now()
  where id = p_resena and destinatario_id = auth.uid() and publicada_en is not null and respuesta is null;
  if not found then raise exception 'No puedes responder a esta reseña (o ya la has respondido)'; end if;
end $$;

create function public.moderar_resena(p_resena uuid, p_ocultar boolean, p_motivo text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.es_revisor() then raise exception 'Solo el equipo de revisión puede hacer esto'; end if;
  if p_ocultar and coalesce(trim(p_motivo), '') = '' then raise exception 'Indica el motivo'; end if;
  update public.resenas set oculta = p_ocultar, motivo_ocultacion = case when p_ocultar then trim(p_motivo) end
  where id = p_resena;
end $$;

revoke execute on function public.dejar_resena(uuid, int, text, int, int, int, int, int, int, text) from public, anon;
revoke execute on function public.responder_resena(uuid, text) from public, anon;
revoke execute on function public.moderar_resena(uuid, boolean, text) from public, anon;
revoke execute on function public.publicar_resenas_pendientes() from public, anon, authenticated;
grant execute on function public.dejar_resena(uuid, int, text, int, int, int, int, int, int, text) to authenticated;
grant execute on function public.responder_resena(uuid, text) to authenticated;
grant execute on function public.moderar_resena(uuid, boolean, text) to authenticated;

-- Vista pública: solo reseñas publicadas y no ocultas, sin la nota privada. Incluye las que
-- ya pasaron los 14 días aunque nadie haya llamado todavía a publicar_resenas_pendientes().
create view public.resenas_publicas as
  select r.id, r.casa_id, r.destinatario_id, r.rol_autor, r.nota_general, r.nota_limpieza, r.nota_fidelidad,
         r.nota_llegada, r.nota_cuidado, r.nota_normas, r.nota_comunicacion, r.texto, r.respuesta,
         r.respondida_en, coalesce(r.publicada_en, (e.salida + 14)::timestamptz) as publicada_en,
         split_part(p.nombre, ' ', 1) as autor_nombre, e.salida
  from public.resenas r
  join public.estancias e on e.id = r.estancia_id
  join public.perfiles p on p.id = r.autor_id
  join public.casas c on c.id = r.casa_id
  where not r.oculta and c.estado = 'publicada'
    and (r.publicada_en is not null or e.salida + 14 <= current_date);

-- Medias para la ficha de la casa (lo que escriben los huéspedes) y para el perfil de cada socio.
create view public.medias_casa as
  select casa_id, round(avg(nota_general)::numeric, 1) as media, count(*)::int as total
  from public.resenas_publicas where rol_autor = 'huesped' group by casa_id;
create view public.medias_socio as
  select destinatario_id as perfil_id, round(avg(nota_general)::numeric, 1) as media, count(*)::int as total
  from public.resenas_publicas group by destinatario_id;

grant select on public.resenas_publicas, public.medias_casa, public.medias_socio to anon, authenticated;
