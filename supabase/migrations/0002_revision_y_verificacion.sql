-- Trueca · revisión de casas y verificación de identidad
-- Ejecutar en Supabase (SQL Editor) después de 0001.

-- Quién puede revisar. Solo se cambia desde el SQL Editor; nadie puede ponérselo a sí mismo
-- (perfiles solo deja actualizar la columna nombre).
alter table public.perfiles add column es_revisor boolean not null default false;

alter table public.casas
  add column motivo_rechazo text,
  add column revisada_por uuid references public.perfiles (id),
  add column revisada_en timestamptz;

create function public.es_revisor() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select es_revisor from public.perfiles where id = auth.uid()), false);
$$;

-- Los revisores ven todas las casas y los perfiles (para saber si la identidad está verificada).
create policy "revisores ven casas" on public.casas for select using (public.es_revisor());
create policy "revisores ven perfiles" on public.perfiles for select using (public.es_revisor());

-- Aprobar o rechazar una casa. Comprueba que quien llama es revisor.
create function public.revisar_casa(p_casa uuid, p_aprobar boolean, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_revisor() then
    raise exception 'Solo el equipo de revisión puede hacer esto';
  end if;
  if not p_aprobar and coalesce(trim(p_motivo), '') = '' then
    raise exception 'Indica el motivo del rechazo';
  end if;
  if p_aprobar and not exists (
    select 1 from public.casas c join public.perfiles p on p.id = c.propietario_id
    where c.id = p_casa and p.identidad_estado = 'verificada'
  ) then
    raise exception 'Antes de publicar, verifica la identidad del propietario';
  end if;
  update public.casas set
    estado = case when p_aprobar then 'publicada' else 'rechazada' end,
    motivo_rechazo = case when p_aprobar then null else trim(p_motivo) end,
    vivienda_verificada_en = case when p_aprobar then now() else vivienda_verificada_en end,
    revisada_por = auth.uid(),
    revisada_en = now()
  where id = p_casa and estado = 'en_revision';
  if not found then
    raise exception 'La casa no existe o ya no está en revisión';
  end if;
end $$;

-- Verificación manual por videollamada (alternativa sin biometría).
create function public.verificar_identidad_manual(p_perfil uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_revisor() then
    raise exception 'Solo el equipo de revisión puede hacer esto';
  end if;
  update public.perfiles set
    identidad_estado = 'verificada',
    identidad_proveedor = 'manual',
    identidad_ref = 'videollamada:' || auth.uid(),
    identidad_verificada_en = now()
  where id = p_perfil;
end $$;

revoke execute on function public.revisar_casa(uuid, boolean, text) from public, anon;
revoke execute on function public.verificar_identidad_manual(uuid) from public, anon;
grant execute on function public.es_revisor() to authenticated;
grant execute on function public.revisar_casa(uuid, boolean, text) to authenticated;
grant execute on function public.verificar_identidad_manual(uuid) to authenticated;

-- El resultado de Didit lo escribe el servidor con la clave secreta (service_role), que se salta RLS.
grant select, update on public.perfiles to service_role;

-- El propietario solo puede tocar los datos de su casa, no los campos de revisión.
revoke insert, update on public.casas from authenticated;
grant insert (propietario_id, titulo, descripcion, municipio, provincia, region, ubicacion, plazas, tipo,
  extras, zona, descuento, modos, estado) on public.casas to authenticated;
grant update (titulo, descripcion, municipio, provincia, region, ubicacion, plazas, tipo,
  extras, zona, descuento, modos, estado) on public.casas to authenticated;
