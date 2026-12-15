-- UVS spec: vendor logins and vendor-only view, follow-ups to vendors, production by vendors, spec stages/products.
-- Paste into Supabase > SQL Editor and press Run. Deletes no data.
alter table public.reminders drop constraint reminders_status_check;
alter table public.reminders add constraint reminders_status_check check (status in ('open','vendor_done','done'));
alter table public.reminders add column if not exists assigned_vendor uuid references public.vendors(id) on delete set null;
alter table public.production_lines alter column run_id drop not null;
alter table public.production_lines add column if not exists colour text, add column if not exists added_by_vendor boolean not null default false;
alter table public.sarees add column if not exists method text[] not null default '{}', add column if not exists production_pcs int;
alter table public.staff_members drop constraint staff_members_role_check;
alter table public.staff_members add constraint staff_members_role_check check (role in ('owner','staff','vendor'));
alter table public.staff_members add column if not exists vendor_id uuid references public.vendors(id) on delete set null;
create or replace function public.is_active_staff() returns boolean language sql stable security definer set search_path=public as $$
  select exists (select 1 from staff_members where user_id = auth.uid() and is_active and role in ('owner','staff')) $$;
create or replace function public.my_vendor() returns uuid language sql stable security definer set search_path=public as $$
  select vendor_id from staff_members where user_id = auth.uid() and is_active and role='vendor' $$;
create or replace function public.vendor_sees(p_saree uuid) returns boolean language sql stable security definer set search_path=public as $$
  select public.my_vendor() is not null and (
    exists (select 1 from workstreams where saree_id=p_saree and vendor_id=public.my_vendor())
    or exists (select 1 from sample_rounds where saree_id=p_saree and vendor_id=public.my_vendor())
    or exists (select 1 from production_lines where saree_id=p_saree and vendor_id=public.my_vendor())
    or exists (select 1 from reminders where saree_id=p_saree and assigned_vendor=public.my_vendor())) $$;
create or replace function public._create_staff_login(p_name text, p_pin text, p_role text) returns uuid
language plpgsql security definer set search_path to 'public','extensions','auth' as $function$
declare v_id uuid := gen_random_uuid(); v_email text := 'u-' || replace(v_id::text,'-','') || '@saree-tracker.internal';
begin
  if coalesce(btrim(p_name),'') = '' then raise exception 'Name is required'; end if;
  if p_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN must be 4 to 8 digits'; end if;
  if p_role not in ('owner','staff','vendor') then raise exception 'Role must be owner, staff or vendor'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, extensions.crypt(p_pin, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', btrim(p_name)), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());
  insert into public.staff_members (user_id, name, role, is_active, login_email) values (v_id, btrim(p_name), p_role, true, v_email);
  return v_id;
end $function$;
create or replace function public.add_vendor_login(p_vendor_id uuid, p_pin text) returns uuid
language plpgsql security definer set search_path=public as $$
declare n text; u uuid;
begin
  if not public.is_owner() then raise exception 'Only the owner can add logins'; end if;
  select name into n from vendors where id=p_vendor_id; if n is null then raise exception 'Vendor not found'; end if;
  if exists (select 1 from staff_members where vendor_id=p_vendor_id and role='vendor') then raise exception 'This vendor already has a login. Change the PIN instead.'; end if;
  u := public._create_staff_login(n, p_pin, 'vendor');
  update staff_members set vendor_id=p_vendor_id where user_id=u;
  return u;
end $$;
revoke all on function public.add_vendor_login(uuid,text) from public, anon; grant execute on function public.add_vendor_login(uuid,text) to authenticated;
drop function if exists public.list_all_staff();
create function public.list_all_staff() returns table(user_id uuid, name text, role text, is_active boolean, vendor_id uuid) language sql stable security definer set search_path=public as $$
  select user_id, name, role, is_active, vendor_id from staff_members where public.is_owner() order by array_position(array['owner','staff','vendor'],role), name $$;
grant execute on function public.list_all_staff() to authenticated;
create or replace function public.list_staff_names() returns table(user_id uuid, name text, role text) language sql stable security definer set search_path=public as $$
  select user_id, name, role from staff_members where is_active order by array_position(array['owner','staff','vendor'],role), name $$;
update public.sarees set product='Top and Dupatta' where product='Suit';
update public.sarees set stage = case split_part(coalesce(stage,''),',',1)
  when 'Sampling' then 'Sampling' when 'Design Approved' then 'Design Approval' when 'Production' then 'Production' when 'Done' then 'Production'
  when 'Colourways' then 'Colourways' when 'Design Approval' then 'Design Approval' else 'Design created' end;
create policy "vendor reads own designs" on public.sarees for select using (public.vendor_sees(id));
create policy "vendor reads own parts" on public.workstreams for select using (vendor_id = public.my_vendor());
create policy "vendor reads own samples" on public.sample_rounds for select using (vendor_id = public.my_vendor());
create policy "vendor reads own design history" on public.design_events for select using (public.vendor_sees(saree_id));
create policy "vendor reads own follow-ups" on public.reminders for select using (assigned_vendor = public.my_vendor());
create policy "vendor reads own production" on public.production_lines for select using (vendor_id = public.my_vendor());
create policy "vendor adds production" on public.production_lines for insert with check (vendor_id = public.my_vendor() and added_by_vendor and status='Proposed' and public.vendor_sees(saree_id));
create policy "vendor reads own record" on public.vendors for select using (id = public.my_vendor());
create policy "vendor reads colour schemes" on public.colour_schemes for select using (public.my_vendor() is not null);
create or replace function public.vendor_followup_done(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin update reminders set status='vendor_done', completed_at=now() where id=p_id and assigned_vendor=public.my_vendor() and status='open';
  if not found then raise exception 'Not your follow-up'; end if; end $$;
create or replace function public.vendor_production_done(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin update production_lines set status='Done' where id=p_id and vendor_id=public.my_vendor() and status in ('In production','Planned');
  if not found then raise exception 'Not your production'; end if; end $$;
revoke all on function public.vendor_followup_done(uuid) from public, anon; grant execute on function public.vendor_followup_done(uuid) to authenticated;
revoke all on function public.vendor_production_done(uuid) from public, anon; grant execute on function public.vendor_production_done(uuid) to authenticated;
