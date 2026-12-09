-- 0009 · Registro con contraseña: el nombre que escribe el socio al crear la cuenta pasa a su perfil.
create or replace function public.al_registrarse() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre) values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'nombre'), 80), ''), split_part(new.email, '@', 1), 'Socio')
  );
  insert into public.cuentas_puntos (perfil_id) values (new.id);
  return new;
end $$;
