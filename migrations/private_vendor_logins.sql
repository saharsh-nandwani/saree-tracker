-- Vendors no longer appear on the public name list; they sign in from their own link.
create or replace function public.list_staff_names() returns table(user_id uuid, name text, role text) language sql stable security definer set search_path=public as $$
  select user_id, name, role from staff_members where is_active and role<>'vendor' order by array_position(array['owner','staff'],role), name $$;
create or replace function public.vendor_login_name(p_uid uuid) returns text language sql stable security definer set search_path=public as $$
  select name from staff_members where user_id=p_uid and role='vendor' and is_active $$;
grant execute on function public.vendor_login_name(uuid) to anon, authenticated;
