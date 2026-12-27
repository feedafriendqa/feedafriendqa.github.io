-- Books for Good sorting portal (bfg-sorting.html)
-- Additive only: new tables bfg_stock, bfg_stock_overrides, bfg_stock_team + two helper functions.

create table if not exists public.bfg_stock_team (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create or replace function public.bfg_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','superadmin'));
$$;

create or replace function public.bfg_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.bfg_is_admin() or exists (select 1 from public.bfg_stock_team t where t.user_id = auth.uid());
$$;

create table if not exists public.bfg_stock (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  -- identification
  isbn text, title text not null, author text, publisher text, published_year int,
  description text, categories text[] not null default '{}', series text, page_count int,
  binding text, language text, cover_url text, meta_source text,
  -- 1 suitability
  suitability text not null default 'review' check (suitability in ('sell','discard','review')),
  suitability_reasons jsonb not null default '[]',
  suitability_source text,
  censor_marks boolean not null default false,
  not_for_library boolean not null default false,
  -- 2 condition
  condition text check (condition in ('like_new','good','acceptable','poor')),
  condition_notes text,
  -- 3/4 prep
  prep_stickers boolean not null default false,
  prep_stamps boolean not null default false,
  stamped boolean not null default false,
  -- 5 price
  suggested_price numeric, price numeric, price_reasons jsonb not null default '[]',
  special_price boolean not null default false,
  -- 6 sorting
  age_group text check (age_group in ('children','adult')),
  sort_category text,
  -- lifecycle
  status text not null default 'processing' check (status in ('processing','ready','sold','discarded','recycled')),
  discard_reason text, sold_at timestamptz, sold_price numeric,
  admin_edited boolean not null default false,
  notes text
);
create index if not exists bfg_stock_isbn_idx on public.bfg_stock (isbn);
create index if not exists bfg_stock_status_idx on public.bfg_stock (status);
create index if not exists bfg_stock_cat_idx on public.bfg_stock (sort_category);

create table if not exists public.bfg_stock_overrides (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  stock_id uuid references public.bfg_stock(id) on delete set null,
  kind text not null check (kind in ('suitability','price','category')),
  isbn text, title text, author text, series text,
  categories text[] not null default '{}',
  original_value text, new_value text,
  original_numeric numeric, new_numeric numeric,
  reason text not null
);
create index if not exists bfg_ovr_isbn_idx on public.bfg_stock_overrides (isbn);
create index if not exists bfg_ovr_author_idx on public.bfg_stock_overrides (lower(author));
create index if not exists bfg_ovr_series_idx on public.bfg_stock_overrides (lower(series));

-- sorters may only edit a book while it is still being processed; admins can always edit
create or replace function public.bfg_stock_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if not public.bfg_is_admin() and old.status <> 'processing' then
    raise exception 'Only an admin can edit a book after it has been processed';
  end if;
  return new;
end $$;
drop trigger if exists bfg_stock_guard_trg on public.bfg_stock;
create trigger bfg_stock_guard_trg before update on public.bfg_stock
  for each row execute function public.bfg_stock_guard();

alter table public.bfg_stock enable row level security;
alter table public.bfg_stock_overrides enable row level security;
alter table public.bfg_stock_team enable row level security;

create policy bfg_stock_select on public.bfg_stock for select to authenticated using (public.bfg_is_staff());
create policy bfg_stock_insert on public.bfg_stock for insert to authenticated with check (public.bfg_is_staff());
create policy bfg_stock_update on public.bfg_stock for update to authenticated using (public.bfg_is_staff()) with check (public.bfg_is_staff());
create policy bfg_stock_delete on public.bfg_stock for delete to authenticated using (public.bfg_is_admin());

create policy bfg_ovr_select on public.bfg_stock_overrides for select to authenticated using (public.bfg_is_staff());
create policy bfg_ovr_insert on public.bfg_stock_overrides for insert to authenticated with check (public.bfg_is_admin());
create policy bfg_ovr_delete on public.bfg_stock_overrides for delete to authenticated using (public.bfg_is_admin());

create policy bfg_team_select on public.bfg_stock_team for select to authenticated using (public.bfg_is_staff());
create policy bfg_team_all on public.bfg_stock_team for all to authenticated using (public.bfg_is_admin()) with check (public.bfg_is_admin());

-- added after first build: colour dot on spine (red = 12+ age warning)
alter table public.bfg_stock add column if not exists colour_dot text check (colour_dot in ('none','removed','red_12plus'));

-- helper functions are only for signed-in users, not anonymous callers
revoke execute on function public.bfg_is_admin() from anon, public;
revoke execute on function public.bfg_is_staff() from anon, public;
grant execute on function public.bfg_is_admin() to authenticated;
grant execute on function public.bfg_is_staff() to authenticated;

-- who submitted the book (shown in the admin queue)
alter table public.bfg_stock add column if not exists created_by_name text;

-- 2026-12-16: public volunteer access (name + number) via edge function bfg-public; tables bfg_volunteers, bfg_public_usage, bfg_settings; created_by_phone; insert guard trigger.
-- (applied as migrations bfg_public_volunteer_access and bfg_public_insert_guard)
