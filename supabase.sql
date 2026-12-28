-- Plak Arşivi veritabanı kurulumu (bir kez çalıştırılır).
-- Her satır bir albüm; data sütunu albümün tamamını tutar.
create table if not exists public.albums (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Satır düzeyi güvenlik: herkes yalnızca kendi albümlerini görür ve değiştirir.
alter table public.albums enable row level security;

drop policy if exists "kendi albumlerini okur" on public.albums;
drop policy if exists "kendi albumunu ekler" on public.albums;
drop policy if exists "kendi albumunu gunceller" on public.albums;
drop policy if exists "kendi albumunu siler" on public.albums;

create policy "kendi albumlerini okur" on public.albums
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "kendi albumunu ekler" on public.albums
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "kendi albumunu gunceller" on public.albums
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "kendi albumunu siler" on public.albums
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Oturum açmamış kimse tabloya erişemez.
revoke all on public.albums from anon;
grant select, insert, update, delete on public.albums to authenticated;
