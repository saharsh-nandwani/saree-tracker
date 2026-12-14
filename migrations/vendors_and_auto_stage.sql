-- Single vendor records + automatic stage. Paste into Supabase > SQL Editor and press Run.
-- Safe to run once. It adds tables and columns and links existing rows; it deletes nothing.

-- ── single vendor records ──
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text, contact_person text, city text, notes text,
  active boolean not null default true,
  created_at timestamptz not null default now());
create unique index if not exists vendors_name_uq on public.vendors (lower(btrim(name)));
alter table public.vendors enable row level security;
drop policy if exists "staff read vendors" on public.vendors;
drop policy if exists "owner manages vendors" on public.vendors;
create policy "staff read vendors" on public.vendors for select using (public.is_active_staff());
create policy "owner manages vendors" on public.vendors for all using (public.is_owner()) with check (public.is_owner());

insert into public.vendors (name, phone, contact_person, city, notes, active)
select distinct on (lower(btrim(name))) btrim(name), phone, contact_person, city, notes, active
from public.manufacturers order by lower(btrim(name)), (phone is null), created_at
on conflict ((lower(btrim(name)))) do nothing;

-- old per-design vendor columns become part rows, so every vendor lives in one place
insert into public.workstreams (saree_id, componenttype, manufacturer, status)
select s.id, x.k, btrim(x.n), 'notstarted' from public.sarees s
cross join lateral (values ('blouse',s.blouse_manufacturer),('embroidery',s.embroidery),('jhalar',s.jhalar),('border',s.lace_border),('blouseembroidery',s.blouse_embroidery),('printing',s.printing)) x(k,n)
where x.n is not null and btrim(x.n)<>''
on conflict (saree_id, componenttype) do update set manufacturer=coalesce(public.workstreams.manufacturer, excluded.manufacturer);

insert into public.vendors (name)
select distinct btrim(n) from (
  select manufacturer n from public.workstreams union all select vendor from public.sample_rounds union all select vendor from public.production_lines) t
where n is not null and btrim(n)<>''
on conflict ((lower(btrim(name)))) do nothing;

alter table public.manufacturers add column if not exists vendor_id uuid references public.vendors(id) on delete cascade;
alter table public.workstreams add column if not exists vendor_id uuid references public.vendors(id) on delete set null;
alter table public.sample_rounds add column if not exists vendor_id uuid references public.vendors(id) on delete set null;
alter table public.production_lines add column if not exists vendor_id uuid references public.vendors(id) on delete set null;
update public.manufacturers m set vendor_id=v.id from public.vendors v where lower(btrim(m.name))=lower(btrim(v.name));
update public.workstreams w set vendor_id=v.id, manufacturer=v.name from public.vendors v where lower(btrim(w.manufacturer))=lower(btrim(v.name));
update public.sample_rounds r set vendor_id=v.id, vendor=v.name from public.vendors v where lower(btrim(r.vendor))=lower(btrim(v.name));
update public.production_lines l set vendor_id=v.id, vendor=v.name from public.vendors v where lower(btrim(l.vendor))=lower(btrim(v.name));
insert into public.manufacturers (name, category, vendor_id)
select distinct v.name, w.componenttype, v.id from public.workstreams w join public.vendors v on v.id=w.vendor_id
where not exists (select 1 from public.manufacturers m where m.vendor_id=v.id and m.category=w.componenttype);
create unique index if not exists manufacturers_vendor_cat_uq on public.manufacturers (vendor_id, category);

-- merge a duplicate vendor into another (owner only)
create or replace function public.merge_vendors(p_from uuid, p_to uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if not public.is_owner() then raise exception 'Only the owner can merge vendors'; end if;
  if p_from = p_to then return; end if;
  select name into n from vendors where id=p_to; if n is null then raise exception 'Vendor not found'; end if;
  update workstreams set vendor_id=p_to, manufacturer=n where vendor_id=p_from;
  update sample_rounds set vendor_id=p_to, vendor=n where vendor_id=p_from;
  update production_lines set vendor_id=p_to, vendor=n where vendor_id=p_from;
  insert into manufacturers (name, category, vendor_id) select n, category, p_to from manufacturers where vendor_id=p_from
    and not exists (select 1 from manufacturers m where m.vendor_id=p_to and m.category=manufacturers.category);
  update vendors t set phone=coalesce(t.phone,f.phone), contact_person=coalesce(t.contact_person,f.contact_person), city=coalesce(t.city,f.city), notes=coalesce(t.notes,f.notes) from vendors f where t.id=p_to and f.id=p_from;
  delete from vendors where id=p_from;
end $$;
revoke all on function public.merge_vendors(uuid,uuid) from public, anon;
grant execute on function public.merge_vendors(uuid,uuid) to authenticated;

-- ── automatic stage: only the early stage, Hold and Done are set by hand ──
alter table public.sarees add column if not exists manual_stage text, add column if not exists on_hold boolean not null default false;
update public.sarees set on_hold = coalesce(stage,'') like '%Hold%',
  manual_stage = (select s from unnest(array['Done','Production','Design Approved','Sampling','CAD Stage','Designing']) s where coalesce(stage,'') like '%'||s||'%' limit 1)
where manual_stage is null;
