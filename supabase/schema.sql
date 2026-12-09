-- Peinio · Esquema inicial para Supabase (Postgres)
-- Ejecutar en: Supabase > SQL Editor > New query > Run

create extension if not exists btree_gist;

-- ---------- Tipos ----------
create type industry_type as enum ('barberia', 'peluqueria', 'estetica');
create type plan_id as enum ('prueba_15', 'basico', 'pro', 'business');
create type staff_role as enum ('owner', 'manager', 'specialist');
create type appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled');
create type payment_method as enum ('efectivo', 'transferencia', 'tarjeta');

-- ---------- Tablas ----------
create table businesses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  industry industry_type not null default 'barberia',
  plan plan_id not null default 'prueba_15',
  trial_ends_at timestamptz default now() + interval '15 days',
  city text default '',
  phone text default '',
  address text default '',
  tagline text default '',
  timezone text not null default 'America/Guayaquil',
  hours jsonb not null default '{"openDays":[1,2,3,4,5,6],"open":"09:00","close":"19:00","slotStepMin":15,"minNoticeMin":60}',
  loyalty jsonb not null default '{"enabled":true,"programName":"Club","stampsRequired":6,"rewardTitle":"1 servicio gratis","cardTheme":"blue","stampLabel":"Visita"}',
  created_at timestamptz not null default now()
);

create table staff (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null, -- cuenta con la que inicia sesión
  name text not null,
  role staff_role not null default 'specialist',
  role_label text default '',
  specialty text default '',
  avatar_color text default 'bg-blue-600 text-white',
  active boolean not null default true,
  working_days int[] not null default '{1,2,3,4,5,6}',
  work_start time not null default '09:00',
  work_end time not null default '19:00',
  break_start time,
  break_end time,
  days_off date[] not null default '{}',
  commission_pct numeric(5,2) not null default 0,
  permissions jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (business_id, user_id)
);

create table services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  description text default '',
  duration_min int not null check (duration_min between 5 and 600),
  price numeric(10,2) not null default 0,
  category text default 'General',
  active boolean not null default true
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  phone text not null,
  notes text default '',
  stamps int not null default 0,
  redeemed_rewards int not null default 0,
  preferred_staff_id uuid references staff(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (business_id, phone)
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  service_id uuid references services(id) on delete set null,
  staff_id uuid not null references staff(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  price numeric(10,2) not null default 0,
  status appointment_status not null default 'confirmed',
  payment_method payment_method,
  notes text default '',
  public_token uuid not null default gen_random_uuid(), -- para el enlace /cita/[token]
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Impide dos citas activas del mismo profesional que se crucen
  exclude using gist (
    staff_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled')
);

create index on appointments (business_id, starts_at);
create unique index on appointments (public_token);

-- ---------- Helpers de permisos ----------
create or replace function is_member(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where business_id = b and user_id = auth.uid() and active);
$$;

create or replace function has_perm(b uuid, perm text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from staff
    where business_id = b and user_id = auth.uid() and active
      and (role = 'owner' or coalesce((permissions ->> perm)::boolean, false))
  );
$$;

-- ---------- RLS ----------
alter table businesses enable row level security;
alter table staff enable row level security;
alter table services enable row level security;
alter table clients enable row level security;
alter table appointments enable row level security;

-- Público: puede ver negocios y servicios activos (página de reservas)
create policy "negocios publicos" on businesses for select using (true);
create policy "servicios publicos" on services for select using (active or is_member(business_id));
create policy "staff publico" on staff for select using (active or is_member(business_id));

-- Miembros del negocio
create policy "editar negocio" on businesses for update using (has_perm(id, 'manage_team'));
create policy "crear negocio" on businesses for insert with check (auth.uid() is not null);
create policy "gestionar equipo" on staff for all
  using (has_perm(business_id, 'manage_team')) with check (has_perm(business_id, 'manage_team'));
create policy "gestionar servicios" on services for all
  using (has_perm(business_id, 'manage_team')) with check (has_perm(business_id, 'manage_team'));
create policy "ver clientes" on clients for select using (is_member(business_id));
create policy "gestionar clientes" on clients for all
  using (has_perm(business_id, 'manage_clients')) with check (has_perm(business_id, 'manage_clients'));
create policy "ver citas" on appointments for select using (
  has_perm(business_id, 'view_all_agendas')
  or staff_id in (select id from staff where user_id = auth.uid())
);
create policy "gestionar citas" on appointments for all
  using (has_perm(business_id, 'manage_appointments'))
  with check (has_perm(business_id, 'manage_appointments'));

-- ---------- Funciones públicas (sin login) ----------
-- Reservar desde la página pública. La restricción EXCLUDE evita choques.
create or replace function book_appointment(
  p_business uuid, p_service uuid, p_staff uuid,
  p_starts_at timestamptz, p_name text, p_phone text, p_notes text default ''
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_srv services;
  v_client uuid;
  v_token uuid;
begin
  select * into v_srv from services where id = p_service and business_id = p_business and active;
  if not found then raise exception 'Servicio no disponible'; end if;
  if p_starts_at < now() then raise exception 'Horario en el pasado'; end if;

  insert into clients (business_id, name, phone)
  values (p_business, p_name, regexp_replace(p_phone, '\s', '', 'g'))
  on conflict (business_id, phone) do update set name = excluded.name
  returning id into v_client;

  insert into appointments (business_id, service_id, staff_id, client_id, starts_at, ends_at, price, notes)
  values (p_business, p_service, p_staff, v_client, p_starts_at,
          p_starts_at + make_interval(mins => v_srv.duration_min), v_srv.price, p_notes)
  returning public_token into v_token;

  return v_token;
end $$;

create or replace function get_appointment_by_token(p_token uuid)
returns table (id uuid, business_id uuid, starts_at timestamptz, ends_at timestamptz,
               status appointment_status, price numeric, service_name text, staff_name text)
language sql stable security definer set search_path = public as $$
  select a.id, a.business_id, a.starts_at, a.ends_at, a.status, a.price, s.name, st.name
  from appointments a
  left join services s on s.id = a.service_id
  join staff st on st.id = a.staff_id
  where a.public_token = p_token;
$$;

create or replace function cancel_appointment_by_token(p_token uuid) returns void
language sql security definer set search_path = public as $$
  update appointments set status = 'cancelled'
  where public_token = p_token and status in ('pending', 'confirmed') and starts_at > now();
$$;

create or replace function reschedule_by_token(p_token uuid, p_starts_at timestamptz, p_staff uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_starts_at < now() then raise exception 'Horario en el pasado'; end if;
  update appointments
     set starts_at = p_starts_at,
         ends_at = p_starts_at + (ends_at - starts_at),
         staff_id = coalesce(p_staff, staff_id),
         reminder_sent_at = null
   where public_token = p_token and status in ('pending', 'confirmed');
end $$;

-- Horarios ocupados de un día (sin datos del cliente) para calcular disponibilidad
create or replace function get_busy_slots(p_business uuid, p_from timestamptz, p_to timestamptz)
returns table (staff_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select staff_id, starts_at, ends_at from appointments
  where business_id = p_business and status <> 'cancelled'
    and starts_at < p_to and ends_at > p_from;
$$;

grant execute on function get_busy_slots, book_appointment, get_appointment_by_token,
  cancel_appointment_by_token, reschedule_by_token to anon, authenticated;
