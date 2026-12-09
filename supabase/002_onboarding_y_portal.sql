-- Peinio · Migración 002: alta de negocio, portal público seguro y sellos automáticos
-- Ejecutar en Supabase > SQL Editor después de schema.sql

-- 1) El staff ya no es legible completo por el público (tenía permisos y comisiones)
drop policy if exists "staff publico" on staff;
create policy "ver staff" on staff for select using (is_member(business_id));

-- Datos públicos mínimos del personal para calcular horarios en la página de reservas
create or replace function get_public_staff(p_business uuid)
returns table (id uuid, name text, role staff_role, role_label text, specialty text,
               avatar_color text, working_days int[], work_start time, work_end time,
               break_start time, break_end time, days_off date[])
language sql stable security definer set search_path = public as $$
  select id, name, role, role_label, specialty, avatar_color, working_days, work_start,
         work_end, break_start, break_end, days_off
  from staff where business_id = p_business and active and role <> 'manager';
$$;

-- Tarjeta de fidelidad por teléfono (portal público)
create or replace function get_loyalty_by_phone(p_business uuid, p_phone text)
returns table (name text, stamps int, redeemed_rewards int)
language sql stable security definer set search_path = public as $$
  select name, stamps, redeemed_rewards from clients
  where business_id = p_business and phone = regexp_replace(p_phone, '\s', '', 'g');
$$;

-- 2) Crear negocio + dueño + primer servicio en una sola operación
create or replace function create_business(
  p_name text, p_industry industry_type, p_plan plan_id, p_city text, p_phone text,
  p_owner_name text, p_service_name text, p_service_price numeric, p_service_duration int,
  p_loyalty jsonb, p_tagline text default ''
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_base text;
  v_slug text;
  v_n int := 0;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión'; end if;

  v_base := trim(both '-' from regexp_replace(lower(
              translate(p_name, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN')), '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then v_base := 'mi-negocio'; end if;
  v_slug := v_base;
  while exists (select 1 from businesses where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into businesses (slug, name, industry, plan, city, phone, tagline, loyalty)
  values (v_slug, p_name, p_industry, p_plan, p_city, p_phone, p_tagline, p_loyalty)
  returning id into v_id;

  insert into staff (business_id, user_id, name, role, role_label, specialty, permissions, commission_pct)
  values (v_id, auth.uid(), coalesce(nullif(p_owner_name, ''), 'Administrador'), 'owner',
          'Dueño', 'Atención general',
          '{"view_all_agendas":true,"manage_appointments":true,"manage_clients":true,"manage_loyalty":true,"view_finances":true,"manage_team":true}',
          0);

  insert into services (business_id, name, description, duration_min, price, category)
  values (v_id, p_service_name, 'Servicio principal del negocio.', p_service_duration, p_service_price, 'Principal');

  return v_id;
end $$;

grant execute on function get_public_staff, get_loyalty_by_phone to anon, authenticated;
grant execute on function create_business to authenticated;

-- 3) Sellos automáticos al completar / revertir una cita (no depende del permiso de clientes)
alter table clients add column if not exists visits_count int not null default 0;
alter table clients add column if not exists last_visit date;

create or replace function trg_appointment_stamps() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_max int;
begin
  select coalesce((loyalty ->> 'stampsRequired')::int, 6) into v_max
  from businesses where id = new.business_id;

  if new.status = 'completed' and old.status <> 'completed' then
    update clients set stamps = least(stamps + 1, v_max), visits_count = visits_count + 1,
           last_visit = (new.starts_at at time zone 'UTC')::date
     where id = new.client_id;
  elsif old.status = 'completed' and new.status <> 'completed' then
    update clients set stamps = greatest(stamps - 1, 0), visits_count = greatest(visits_count - 1, 0)
     where id = new.client_id;
  end if;
  return new;
end $$;

drop trigger if exists appointment_stamps on appointments;
create trigger appointment_stamps after update of status on appointments
for each row execute function trg_appointment_stamps();

-- 4) Datos de la cita pública: incluir negocio, servicio, staff y cliente
drop function if exists get_appointment_by_token(uuid);
create or replace function get_appointment_by_token(p_token uuid)
returns table (id uuid, business_id uuid, service_id uuid, staff_id uuid, starts_at timestamptz,
               ends_at timestamptz, status appointment_status, price numeric,
               service_name text, staff_name text, client_name text)
language sql stable security definer set search_path = public as $$
  select a.id, a.business_id, a.service_id, a.staff_id, a.starts_at, a.ends_at, a.status, a.price,
         s.name, st.name, c.name
  from appointments a
  left join services s on s.id = a.service_id
  join staff st on st.id = a.staff_id
  join clients c on c.id = a.client_id
  where a.public_token = p_token;
$$;
grant execute on function get_appointment_by_token to anon, authenticated;

-- El cliente puede reprogramar: excluir su propia cita del cálculo de horarios ocupados
drop function if exists get_busy_slots(uuid, timestamptz, timestamptz);
create or replace function get_busy_slots(p_business uuid, p_from timestamptz, p_to timestamptz,
                                          p_exclude_token uuid default null)
returns table (staff_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select staff_id, starts_at, ends_at from appointments
  where business_id = p_business and status <> 'cancelled'
    and starts_at < p_to and ends_at > p_from
    and (p_exclude_token is null or public_token <> p_exclude_token);
$$;
grant execute on function get_busy_slots(uuid, timestamptz, timestamptz, uuid) to anon, authenticated;
