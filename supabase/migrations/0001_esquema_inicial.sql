-- Trueca · esquema inicial (PostgreSQL / Supabase, región UE)
-- Aún no aplicado a ninguna base de datos: no hay proyecto de Supabase contratado.

create extension if not exists postgis;

-- ---------------------------------------------------------------------------
-- Socios
-- ---------------------------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  creado_en timestamptz not null default now(),
  -- Resultado de la verificación de identidad. El documento lo guarda el proveedor, nunca nosotros.
  identidad_estado text not null default 'pendiente'
    check (identidad_estado in ('pendiente', 'verificada', 'rechazada')),
  identidad_proveedor text,              -- 'didit' | 'stripe_identity' | 'manual'
  identidad_ref text,                    -- id de la sesión en el proveedor
  identidad_verificada_en timestamptz,
  es_fundador boolean not null default false,
  suspendido_hasta timestamptz
);

-- ---------------------------------------------------------------------------
-- Casas
-- ---------------------------------------------------------------------------
create type tipo_casa as enum ('piso', 'pueblo', 'rural', 'chalet');
create type zona_casa as enum ('muy_demandada', 'demandada', 'media', 'tranquila', 'poco_conocida');
create type modo_intercambio as enum ('reciproco', 'puntos', 'cadena');

create table public.casas (
  id uuid primary key default gen_random_uuid(),
  propietario_id uuid not null references public.perfiles (id) on delete cascade,
  titulo text not null,
  descripcion text not null default '',
  municipio text not null,
  provincia text not null,
  region text not null default 'interior' check (region in ('interior', 'costa', 'montana')),
  -- Ubicación aproximada (se muestra con un radio, nunca la dirección exacta hasta confirmar).
  ubicacion geography (point, 4326),
  plazas int not null check (plazas between 1 and 30),
  tipo tipo_casa not null,
  extras text[] not null default '{}',
  zona zona_casa not null default 'media',
  poca_oferta boolean not null default false, -- lo marca el sistema (menos de 10 casas en 30 km)
  descuento numeric(3, 2) not null default 0 check (descuento between 0 and 0.2),
  modos modo_intercambio[] not null default '{reciproco,puntos,cadena}',
  estado text not null default 'borrador'
    check (estado in ('borrador', 'en_revision', 'publicada', 'pausada', 'rechazada')),
  vivienda_verificada_en timestamptz,
  baja_busqueda_hasta timestamptz,
  creada_en timestamptz not null default now()
);
create index casas_ubicacion_idx on public.casas using gist (ubicacion);

-- Documentos de titularidad: bucket privado; se borran tras la revisión.
create table public.verificaciones_vivienda (
  id uuid primary key default gen_random_uuid(),
  casa_id uuid not null references public.casas (id) on delete cascade,
  ruta_documento text,                   -- ruta en el bucket privado, null cuando ya se ha borrado
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  revisado_por uuid references public.perfiles (id),
  revisado_en timestamptz,
  notas text
);

create table public.disponibilidad (
  casa_id uuid not null references public.casas (id) on delete cascade,
  desde date not null,
  hasta date not null check (hasta > desde),
  primary key (casa_id, desde)
);

-- ---------------------------------------------------------------------------
-- Intercambios (recíproco, puntos, cadena o acuerdo directo)
-- ---------------------------------------------------------------------------
create table public.intercambios (
  id uuid primary key default gen_random_uuid(),
  modo text not null check (modo in ('reciproco', 'puntos', 'cadena', 'directo')),
  estado text not null default 'propuesto'
    check (estado in ('propuesto', 'aceptado', 'confirmado', 'en_curso', 'completado', 'cancelado', 'caducado')),
  compensar_diferencia boolean not null default false, -- solo en acuerdos directos, ambos lo marcan
  caduca_en timestamptz not null default now() + interval '72 hours',
  creado_en timestamptz not null default now()
);

-- Una estancia = un socio se aloja en una casa unas fechas.
create table public.estancias (
  id uuid primary key default gen_random_uuid(),
  intercambio_id uuid not null references public.intercambios (id) on delete cascade,
  huesped_id uuid not null references public.perfiles (id),
  casa_id uuid not null references public.casas (id),
  llegada date not null,
  salida date not null check (salida > llegada),
  temporada text not null check (temporada in ('alta', 'media', 'baja')),
  puntos_huesped int not null default 0,   -- lo que paga el huésped
  puntos_anfitrion int not null default 0, -- lo que recibe el anfitrión (con bonus)
  desglose jsonb not null default '{}',    -- copia del cálculo, para que sea auditable
  aceptada_por_huesped boolean not null default false,
  aceptada_por_anfitrion boolean not null default false,
  incidencia_grave boolean not null default false
);

-- ---------------------------------------------------------------------------
-- Libro de puntos: doble entrada, filas inmutables. El saldo es la suma.
-- ---------------------------------------------------------------------------
create table public.cuentas_puntos (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid references public.perfiles (id),
  -- Cuentas del sistema: 'emision' (bonus y bienvenidas), 'retirada' (puntos que salen de circulación),
  -- 'retencion' (puntos bloqueados hasta 48 h tras la llegada).
  sistema text unique check (sistema in ('emision', 'retirada', 'retencion')),
  check ((perfil_id is null) <> (sistema is null))
);
create unique index cuentas_puntos_perfil_uq on public.cuentas_puntos (perfil_id) where perfil_id is not null;

create table public.movimientos_puntos (
  id bigint generated always as identity primary key,
  operacion uuid not null,                 -- agrupa los asientos de una misma operación
  cuenta_id uuid not null references public.cuentas_puntos (id),
  importe int not null check (importe <> 0), -- positivo = entra, negativo = sale
  concepto text not null check (concepto in (
    'bienvenida', 'referido', 'reserva', 'liberacion', 'bonus', 'cancelacion_devolucion',
    'cancelacion_retirada', 'compensacion_anfitrion', 'acuerdo_directo', 'traspaso_familiar', 'caducidad'
  )),
  estancia_id uuid references public.estancias (id),
  creado_en timestamptz not null default now()
);
create index movimientos_cuenta_idx on public.movimientos_puntos (cuenta_id);

-- Cada operación debe cuadrar (la suma de sus asientos es 0).
create function public.comprobar_operacion_cuadrada() returns trigger language plpgsql as $$
begin
  if (select coalesce(sum(importe), 0) from public.movimientos_puntos where operacion = new.operacion) <> 0 then
    raise exception 'La operación % no cuadra', new.operacion;
  end if;
  return null;
end $$;
create constraint trigger operacion_cuadrada
  after insert on public.movimientos_puntos
  deferrable initially deferred
  for each row execute function public.comprobar_operacion_cuadrada();

-- Los movimientos no se modifican ni se borran: se corrigen con otro asiento.
create function public.impedir_cambios() returns trigger language plpgsql as $$
begin
  raise exception 'Los movimientos de puntos son inmutables';
end $$;
create trigger movimientos_inmutables before update or delete on public.movimientos_puntos
  for each row execute function public.impedir_cambios();

create view public.saldos as
  select c.perfil_id, c.sistema, coalesce(sum(m.importe), 0)::int as saldo
  from public.cuentas_puntos c left join public.movimientos_puntos m on m.cuenta_id = c.id
  group by c.id;

-- ---------------------------------------------------------------------------
-- Mensajes
-- ---------------------------------------------------------------------------
create table public.conversaciones (
  id uuid primary key default gen_random_uuid(),
  casa_id uuid references public.casas (id),
  intercambio_id uuid references public.intercambios (id),
  creada_en timestamptz not null default now()
);
create table public.participantes (
  conversacion_id uuid not null references public.conversaciones (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  primary key (conversacion_id, perfil_id)
);
create table public.mensajes (
  id bigint generated always as identity primary key,
  conversacion_id uuid not null references public.conversaciones (id) on delete cascade,
  autor_id uuid references public.perfiles (id), -- null = mensaje del sistema
  texto text not null check (length(texto) between 1 and 4000),
  creado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Cuota anual (Stripe). Aquí solo el estado; los cobros viven en Stripe.
-- ---------------------------------------------------------------------------
create table public.cuotas (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id),
  importe_eur numeric(6, 2) not null,      -- 81,00 o 51,00 (fundador), comisión incluida
  stripe_subscription_id text unique,
  vigente_desde date not null,
  vigente_hasta date not null,
  estado text not null check (estado in ('activa', 'cancelada', 'impagada', 'desistida'))
);

-- ---------------------------------------------------------------------------
-- Seguridad por filas
-- ---------------------------------------------------------------------------
alter table public.perfiles enable row level security;
alter table public.casas enable row level security;
alter table public.verificaciones_vivienda enable row level security;
alter table public.disponibilidad enable row level security;
alter table public.intercambios enable row level security;
alter table public.estancias enable row level security;
alter table public.cuentas_puntos enable row level security;
alter table public.movimientos_puntos enable row level security;
alter table public.conversaciones enable row level security;
alter table public.participantes enable row level security;
alter table public.mensajes enable row level security;
alter table public.cuotas enable row level security;

create policy "perfil propio" on public.perfiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "casas publicadas visibles" on public.casas for select using (estado = 'publicada' or propietario_id = auth.uid());
-- El propietario no puede publicarse a sí mismo: 'publicada' y 'rechazada' solo las pone el equipo tras verificar.
create policy "casas propias" on public.casas for all using (propietario_id = auth.uid())
  with check (propietario_id = auth.uid() and estado in ('borrador', 'en_revision', 'pausada'));
create policy "verificacion propia" on public.verificaciones_vivienda for select
  using (exists (select 1 from public.casas c where c.id = casa_id and c.propietario_id = auth.uid()));
create policy "disponibilidad visible" on public.disponibilidad for select using (true);
create policy "disponibilidad propia" on public.disponibilidad for all
  using (exists (select 1 from public.casas c where c.id = casa_id and c.propietario_id = auth.uid()));
create policy "estancias propias" on public.estancias for select
  using (huesped_id = auth.uid() or exists (select 1 from public.casas c where c.id = casa_id and c.propietario_id = auth.uid()));
create policy "intercambios propios" on public.intercambios for select
  using (exists (select 1 from public.estancias e join public.casas c on c.id = e.casa_id
                 where e.intercambio_id = intercambios.id and (e.huesped_id = auth.uid() or c.propietario_id = auth.uid())));
create policy "cuenta propia" on public.cuentas_puntos for select using (perfil_id = auth.uid());
create policy "movimientos propios" on public.movimientos_puntos for select
  using (exists (select 1 from public.cuentas_puntos c where c.id = cuenta_id and c.perfil_id = auth.uid()));
create policy "conversaciones propias" on public.conversaciones for select
  using (exists (select 1 from public.participantes p where p.conversacion_id = conversaciones.id and p.perfil_id = auth.uid()));
create policy "participantes propios" on public.participantes for select using (perfil_id = auth.uid());
create policy "leer mensajes" on public.mensajes for select
  using (exists (select 1 from public.participantes p where p.conversacion_id = mensajes.conversacion_id and p.perfil_id = auth.uid()));
create policy "escribir mensajes" on public.mensajes for insert
  with check (autor_id = auth.uid() and exists (select 1 from public.participantes p
              where p.conversacion_id = mensajes.conversacion_id and p.perfil_id = auth.uid()));
create policy "cuota propia" on public.cuotas for select using (perfil_id = auth.uid());
-- Los movimientos de puntos, estancias e intercambios solo se escriben desde el servidor (service role),
-- nunca desde el navegador.

insert into public.cuentas_puntos (sistema) values ('emision'), ('retirada'), ('retencion');

-- Al registrarse alguien, se crea su perfil y su cuenta de puntos.
create function public.al_registrarse() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre) values (new.id, coalesce(split_part(new.email, '@', 1), 'Socio'));
  insert into public.cuentas_puntos (perfil_id) values (new.id);
  return new;
end $$;
create trigger al_registrarse after insert on auth.users
  for each row execute function public.al_registrarse();

-- Permisos de la API (el acceso automático a tablas nuevas está desactivado en el proyecto).
-- Las políticas de seguridad por filas de arriba limitan qué filas ve cada uno.
grant usage on schema public to anon, authenticated;
grant select on public.casas, public.disponibilidad to anon, authenticated;
grant insert, update, delete on public.casas, public.disponibilidad to authenticated;
grant select, update (nombre) on public.perfiles to authenticated;
grant select on public.verificaciones_vivienda, public.intercambios, public.estancias,
  public.cuentas_puntos, public.movimientos_puntos, public.conversaciones, public.participantes,
  public.cuotas to authenticated;
grant select, insert on public.mensajes to authenticated;
grant select on public.saldos to authenticated;
alter view public.saldos set (security_invoker = true);
