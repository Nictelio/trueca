-- 0008 · Fotos de las casas (públicas) y documentos de titularidad (privados, se borran tras revisar).
-- Las rutas de los archivos empiezan siempre por el id de la casa: <casa_id>/<archivo>.

-- ---------------------------------------------------------------------------
-- Espacios de almacenamiento
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('fotos-casas', 'fotos-casas', true, 5242880, array['image/jpeg', 'image/webp']),
  ('documentos-vivienda', 'documentos-vivienda', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create function public.es_mi_casa(p_casa text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from casas where id::text = p_casa and propietario_id = auth.uid());
$$;
grant execute on function public.es_mi_casa(text) to authenticated;

create policy "fotos: ver" on storage.objects for select
  using (bucket_id = 'fotos-casas');
create policy "fotos: subir a mi casa" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-casas' and public.es_mi_casa((storage.foldername(name))[1]));
create policy "fotos: borrar de mi casa" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-casas' and public.es_mi_casa((storage.foldername(name))[1]));

create policy "documentos: subir de mi casa" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos-vivienda' and public.es_mi_casa((storage.foldername(name))[1]));
create policy "documentos: ver propietario o revisor" on storage.objects for select to authenticated
  using (bucket_id = 'documentos-vivienda' and (public.es_mi_casa((storage.foldername(name))[1]) or public.es_revisor()));
create policy "documentos: borrar revisor o propietario" on storage.objects for delete to authenticated
  using (bucket_id = 'documentos-vivienda' and (public.es_mi_casa((storage.foldername(name))[1]) or public.es_revisor()));

-- ---------------------------------------------------------------------------
-- Fotos: orden y relación con la casa
-- ---------------------------------------------------------------------------
create table public.fotos_casa (
  id uuid primary key default gen_random_uuid(),
  casa_id uuid not null references public.casas (id) on delete cascade,
  ruta text not null unique,
  orden int not null default 0,
  creada_en timestamptz not null default now()
);
create index fotos_casa_idx on public.fotos_casa (casa_id, orden);
create function public.num_fotos(p_casa uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from fotos_casa where casa_id = p_casa;
$$;
grant execute on function public.num_fotos(uuid) to authenticated;
alter table public.fotos_casa enable row level security;
create policy "fotos visibles" on public.fotos_casa for select
  using (exists (select 1 from casas c where c.id = casa_id
                 and (c.estado = 'publicada' or c.propietario_id = auth.uid() or public.es_revisor())));
create policy "fotos propias: añadir" on public.fotos_casa for insert to authenticated
  with check (public.es_mi_casa(casa_id::text) and ruta like casa_id::text || '/%'
              and public.num_fotos(casa_id) < 20);
create policy "fotos propias: ordenar" on public.fotos_casa for update to authenticated
  using (public.es_mi_casa(casa_id::text)) with check (public.es_mi_casa(casa_id::text));
create policy "fotos propias: quitar" on public.fotos_casa for delete to authenticated
  using (public.es_mi_casa(casa_id::text));
grant select on public.fotos_casa to anon, authenticated;
grant insert (casa_id, ruta, orden), update (orden), delete on public.fotos_casa to authenticated;

-- ---------------------------------------------------------------------------
-- Documento de titularidad: lo sube el propietario; el equipo lo ve y lo borra al decidir.
-- ---------------------------------------------------------------------------
create policy "verificacion: enviar la mía" on public.verificaciones_vivienda for insert to authenticated
  with check (public.es_mi_casa(casa_id::text) and ruta_documento like casa_id::text || '/%');
create policy "verificacion: revisores" on public.verificaciones_vivienda for select using (public.es_revisor());
grant insert (casa_id, ruta_documento) on public.verificaciones_vivienda to authenticated;

-- Tras decidir, el equipo borra el archivo y deja constancia aquí (sin el documento).
create function public.cerrar_verificacion_vivienda(p_verificacion uuid, p_aprobada boolean, p_notas text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_revisor() then raise exception 'Solo el equipo de revisión'; end if;
  update verificaciones_vivienda set
    estado = case when p_aprobada then 'aprobada' else 'rechazada' end,
    ruta_documento = null, revisado_por = auth.uid(), revisado_en = now(), notas = nullif(trim(coalesce(p_notas, '')), '')
  where id = p_verificacion;
end $$;
revoke execute on function public.cerrar_verificacion_vivienda(uuid, boolean, text) from public, anon;
grant execute on function public.cerrar_verificacion_vivienda(uuid, boolean, text) to authenticated;
