-- 旅帳 資料庫結構
-- 在 Supabase 後台 SQL Editor 貼上整份執行一次即可。

-- 伺服器寫入時間：同步時用它判斷「哪些資料更新過」，不受手機時鐘誤差影響
create or replace function public.touch_server_updated_at()
returns trigger language plpgsql as $$
begin
  new.server_updated_at := now();
  return new;
end $$;

create table if not exists public.trips (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  start_date date not null,
  end_date date not null,
  currency text not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid,                -- null = 日常記帳
  amount numeric(16, 2) not null,
  currency text not null,
  category text not null,      -- 預設分類代碼或自訂分類 id
  payment text not null,
  spent_at text not null,      -- 當地時間 YYYY-MM-DDTHH:mm，不做時區轉換
  note text not null default '',
  lat double precision,
  lng double precision,
  place text not null default '',
  photo_id uuid,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_updated_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null,
  photo_id uuid,
  text text not null default '',
  tape text not null default 'cream',  -- 照片紙膠帶樣式
  happened_at text not null,
  lat double precision,
  lng double precision,
  place text not null default '',
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  color text not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['trips', 'expenses', 'memories', 'categories'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before insert or update on public.%I
                    for each row execute function public.touch_server_updated_at()', t);
    execute format('create index if not exists %I on public.%I (user_id, server_updated_at)', t || '_sync_idx', t);

    -- 每個人只能讀寫自己的資料
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated
                    using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- 照片：私人 bucket，路徑為 <user_id>/<photo_id>.jpg，只有本人能讀寫
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists photos_own on storage.objects;
create policy photos_own on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
