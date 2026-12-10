-- Peinio · Migración 003: invitar personal, logo del negocio y prueba gratis obligatoria
-- Ejecutar en Supabase > SQL Editor después de 002

-- 1) Invitaciones: cada profesional sin cuenta tiene un código para unirse
alter table staff add column if not exists invite_token uuid default gen_random_uuid();
update staff set invite_token = gen_random_uuid() where user_id is null and invite_token is null;
create unique index if not exists staff_invite_token_key on staff (invite_token);

-- Datos públicos de una invitación (para mostrar "Te invitaron a ...")
create or replace function get_invite(p_token uuid)
returns table (business_name text, staff_name text, role_label text, already_used boolean)
language sql stable security definer set search_path = public as $$
  select b.name, s.name, s.role_label, s.user_id is not null
  from staff s join businesses b on b.id = s.business_id
  where s.invite_token = p_token;
$$;

-- Aceptar la invitación con la cuenta que tiene la sesión iniciada
create or replace function accept_invite(p_token uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_business uuid;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión'; end if;
  select business_id into v_business from staff where invite_token = p_token and user_id is null;
  if v_business is null then raise exception 'La invitación no es válida o ya fue usada'; end if;
  if exists (select 1 from staff where business_id = v_business and user_id = auth.uid()) then
    raise exception 'Tu cuenta ya pertenece a este negocio';
  end if;
  update staff set user_id = auth.uid(), invite_token = null where invite_token = p_token;
  return v_business;
end $$;

grant execute on function get_invite to anon, authenticated;
grant execute on function accept_invite to authenticated;

-- 2) Logo del negocio (Supabase Storage, carpeta por negocio)
alter table businesses add column if not exists logo_url text;

insert into storage.buckets (id, name, public)
values ('logos', 'logos', true)
on conflict (id) do nothing;

drop policy if exists "logos lectura publica" on storage.objects;
create policy "logos lectura publica" on storage.objects for select
  using (bucket_id = 'logos');

drop policy if exists "logos subir" on storage.objects;
create policy "logos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and has_perm(((storage.foldername(name))[1])::uuid, 'manage_team'));

drop policy if exists "logos editar" on storage.objects;
create policy "logos editar" on storage.objects for update to authenticated
  using (bucket_id = 'logos' and has_perm(((storage.foldername(name))[1])::uuid, 'manage_team'));

drop policy if exists "logos borrar" on storage.objects;
create policy "logos borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and has_perm(((storage.foldername(name))[1])::uuid, 'manage_team'));

-- 3) Todo negocio nuevo empieza en la prueba de 15 días (el plan pagado se activa al cobrar)
-- Los negocios creados hasta hoy pasan a la prueba (aún no hay pagos reales)
update businesses set plan = 'prueba_15', trial_ends_at = now() + interval '15 days'
where plan <> 'prueba_15';

create or replace function trg_force_trial() returns trigger
language plpgsql as $$
begin
  new.plan := 'prueba_15';
  new.trial_ends_at := now() + interval '15 days';
  return new;
end $$;

drop trigger if exists businesses_force_trial on businesses;
create trigger businesses_force_trial before insert on businesses
for each row execute function trg_force_trial();

-- El plan solo puede cambiarlo el sistema de pagos (no el dueño desde el navegador)
create or replace function trg_protect_plan() returns trigger
language plpgsql as $$
begin
  if (new.plan is distinct from old.plan or new.trial_ends_at is distinct from old.trial_ends_at)
     and coalesce(auth.role(), '') <> 'service_role' then
    new.plan := old.plan;
    new.trial_ends_at := old.trial_ends_at;
  end if;
  return new;
end $$;

drop trigger if exists businesses_protect_plan on businesses;
create trigger businesses_protect_plan before update on businesses
for each row execute function trg_protect_plan();
