-- =============================================================
-- SmartBooking — СКРИПТ ИСПРАВЛЕНИЯ существующей БД
-- =============================================================
-- Выполните в Supabase → SQL Editor → New Query → Run
--
-- Этот скрипт безопасен для повторного выполнения.
-- Он НЕ удаляет данные, только исправляет структуру.
-- =============================================================

-- ==================== 1. РАСШИРЕНИЯ ==========================
create extension if not exists "uuid-ossp";

-- ==================== 2. ТИПЫ (ENUM) =========================
do $$ begin
  create type user_role as enum ('client', 'master', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type payment_status as enum ('unpaid', 'paid', 'refunded');
exception when duplicate_object then null;
end $$;

-- ==================== 3. ТАБЛИЦЫ =============================

-- profiles
create table if not exists profiles (
  id          uuid references auth.users(id) on delete cascade primary key,
  full_name   text         not null default '',
  phone       text,
  role        user_role    not null default 'client',
  is_blocked  boolean      not null default false,
  created_at  timestamptz  not null default now(),
  updated_at  timestamptz  not null default now()
);

-- services
create table if not exists services (
  id                uuid         primary key default uuid_generate_v4(),
  master_id         uuid         not null references profiles(id) on delete cascade,
  name              text         not null,
  description       text,
  price             numeric(10,2) not null default 0,
  duration_minutes  integer      not null default 60,
  is_active         boolean      not null default true,
  created_at        timestamptz  not null default now()
);

-- master_schedule
create table if not exists master_schedule (
  id           uuid     primary key default uuid_generate_v4(),
  master_id    uuid     not null references profiles(id) on delete cascade,
  day_of_week  integer  not null check (day_of_week between 0 and 6),
  start_time   time     not null,
  end_time     time     not null,
  is_active    boolean  not null default true
);

-- bookings
create table if not exists bookings (
  id              uuid            primary key default uuid_generate_v4(),
  client_id       uuid            not null references profiles(id) on delete cascade,
  master_id       uuid            not null references profiles(id) on delete cascade,
  service_id      uuid            not null references services(id) on delete cascade,
  booking_date    date            not null,
  start_time      time            not null,
  end_time        time            not null,
  status          booking_status  not null default 'pending',
  payment_status  payment_status  not null default 'unpaid',
  total_price     numeric(10,2)   not null default 0,
  notes           text,
  created_at      timestamptz     not null default now(),
  updated_at      timestamptz     not null default now()
);

-- notifications
create table if not exists notifications (
  id          uuid         primary key default uuid_generate_v4(),
  user_id     uuid         not null references profiles(id) on delete cascade,
  title       text         not null,
  message     text         not null,
  is_read     boolean      not null default false,
  created_at  timestamptz  not null default now()
);

-- ==================== 4. ИНДЕКСЫ =============================
create index if not exists idx_bookings_master_date on bookings (master_id, booking_date);
create index if not exists idx_bookings_client on bookings (client_id);

-- ==================== 5. RLS =================================
alter table profiles        enable row level security;
alter table services        enable row level security;
alter table master_schedule enable row level security;
alter table bookings        enable row level security;
alter table notifications   enable row level security;

-- ---------- Удаляем ВСЕ старые политики (чтобы не было дублей) ----------

-- profiles
drop policy if exists "Users can read own profile"        on profiles;
drop policy if exists "Users can update own profile"       on profiles;
drop policy if exists "Admins can read all profiles"       on profiles;
drop policy if exists "Admins can update all profiles"     on profiles;
drop policy if exists "profiles_select_authenticated"      on profiles;
drop policy if exists "profiles_update_own"                on profiles;
drop policy if exists "profiles_update_admin"              on profiles;

-- services
drop policy if exists "Anyone can read active services"    on services;
drop policy if exists "Masters can manage own services"    on services;
drop policy if exists "services_select_active"             on services;
drop policy if exists "services_insert_master"             on services;
drop policy if exists "services_update_master"             on services;
drop policy if exists "services_delete_master"             on services;

-- master_schedule
drop policy if exists "Anyone can read schedules"          on master_schedule;
drop policy if exists "Masters can manage own schedule"    on master_schedule;
drop policy if exists "schedule_select_all"                on master_schedule;
drop policy if exists "schedule_insert_master"             on master_schedule;
drop policy if exists "schedule_update_master"             on master_schedule;
drop policy if exists "schedule_delete_master"             on master_schedule;

-- bookings
drop policy if exists "Clients can read own bookings"      on bookings;
drop policy if exists "Masters can read their bookings"    on bookings;
drop policy if exists "Clients can create bookings"        on bookings;
drop policy if exists "Clients can cancel own bookings"    on bookings;
drop policy if exists "Masters can update their bookings"  on bookings;
drop policy if exists "Admins can manage all bookings"     on bookings;
drop policy if exists "bookings_select_client"             on bookings;
drop policy if exists "bookings_select_master"             on bookings;
drop policy if exists "bookings_select_admin"              on bookings;
drop policy if exists "bookings_insert_client"             on bookings;
drop policy if exists "bookings_update_client"             on bookings;
drop policy if exists "bookings_update_master"             on bookings;
drop policy if exists "bookings_update_admin"              on bookings;

-- notifications
drop policy if exists "Users can read own notifications"       on notifications;
drop policy if exists "Users can update own notifications"     on notifications;
drop policy if exists "notifications_select_own"               on notifications;
drop policy if exists "notifications_update_own"               on notifications;
drop policy if exists "notifications_insert_authenticated"     on notifications;

-- ---------- Создаём ПРАВИЛЬНЫЕ политики заново ----------

-- PROFILES
create policy "profiles_select" on profiles
  for select to authenticated using (true);

create policy "profiles_update_own" on profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

create policy "profiles_update_admin" on profiles
  for update to authenticated
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- SERVICES
create policy "services_select" on services
  for select to authenticated
  using (is_active = true or auth.uid() = master_id);

create policy "services_insert" on services
  for insert to authenticated
  with check (auth.uid() = master_id);

create policy "services_update" on services
  for update to authenticated
  using (auth.uid() = master_id) with check (auth.uid() = master_id);

create policy "services_delete" on services
  for delete to authenticated
  using (auth.uid() = master_id);

-- MASTER_SCHEDULE
create policy "schedule_select" on master_schedule
  for select to authenticated using (true);

create policy "schedule_insert" on master_schedule
  for insert to authenticated
  with check (auth.uid() = master_id);

create policy "schedule_update" on master_schedule
  for update to authenticated
  using (auth.uid() = master_id) with check (auth.uid() = master_id);

create policy "schedule_delete" on master_schedule
  for delete to authenticated
  using (auth.uid() = master_id);

-- BOOKINGS
create policy "bookings_select_client" on bookings
  for select to authenticated
  using (auth.uid() = client_id);

create policy "bookings_select_master" on bookings
  for select to authenticated
  using (auth.uid() = master_id);

create policy "bookings_select_admin" on bookings
  for select to authenticated
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

create policy "bookings_insert" on bookings
  for insert to authenticated
  with check (auth.uid() = client_id);

create policy "bookings_update_client" on bookings
  for update to authenticated
  using (auth.uid() = client_id);

create policy "bookings_update_master" on bookings
  for update to authenticated
  using (auth.uid() = master_id);

create policy "bookings_update_admin" on bookings
  for update to authenticated
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- NOTIFICATIONS
create policy "notifications_select" on notifications
  for select to authenticated
  using (auth.uid() = user_id);

create policy "notifications_update" on notifications
  for update to authenticated
  using (auth.uid() = user_id);

create policy "notifications_insert" on notifications
  for insert to authenticated
  with check (true);

-- ==================== 6. ТРИГГЕРЫ ============================

-- 6a. Создание профиля при регистрации (максимально защищённая версия)
create or replace function handle_new_user()
returns trigger as $$
declare
  v_role text;
  v_final_role user_role;
  v_name text;
begin
  -- Безопасное извлечение имени
  v_name := '';
  if new.raw_user_meta_data is not null then
    v_name := coalesce(new.raw_user_meta_data->>'full_name', '');
  end if;

  -- Безопасное извлечение роли
  v_final_role := 'client';
  if new.raw_user_meta_data is not null then
    v_role := new.raw_user_meta_data->>'role';
    if v_role in ('client', 'master', 'admin') then
      v_final_role := v_role::user_role;
    end if;
  end if;

  -- Вставка с обработкой дубликата
  insert into public.profiles (id, full_name, role)
  values (new.id, v_name, v_final_role)
  on conflict (id) do nothing;

  return new;
exception when others then
  -- Если что-то пошло не так — всё равно не блокируем регистрацию
  raise warning 'handle_new_user failed for %: %', new.id, sqlerrm;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- 6b. Уведомление при новой записи
create or replace function notify_on_new_booking()
returns trigger as $$
declare
  v_service_name text;
  v_client_name  text;
begin
  select name into v_service_name from services where id = new.service_id;
  select full_name into v_client_name from profiles where id = new.client_id;

  insert into notifications (user_id, title, message)
  values (
    new.master_id,
    'Новая запись',
    'Клиент ' || coalesce(v_client_name, '?') || ' записался на «'
      || coalesce(v_service_name, '?') || '» '
      || to_char(new.booking_date, 'DD.MM.YYYY')
      || ' в ' || to_char(new.start_time, 'HH24:MI')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_booking_created on bookings;
create trigger on_booking_created
  after insert on bookings
  for each row execute function notify_on_new_booking();

-- 6c. Уведомление при отмене записи
create or replace function notify_on_booking_cancelled()
returns trigger as $$
declare
  v_service_name text;
begin
  if old.status is distinct from 'cancelled' and new.status = 'cancelled' then
    select name into v_service_name from services where id = new.service_id;

    if auth.uid() = new.client_id then
      insert into notifications (user_id, title, message)
      values (new.master_id, 'Запись отменена',
        'Клиент отменил запись на «' || coalesce(v_service_name, '?')
        || '» ' || to_char(new.booking_date, 'DD.MM.YYYY'));
    end if;

    if auth.uid() = new.master_id then
      insert into notifications (user_id, title, message)
      values (new.client_id, 'Запись отменена мастером',
        'Мастер отменил вашу запись на «' || coalesce(v_service_name, '?')
        || '» ' || to_char(new.booking_date, 'DD.MM.YYYY'));
    end if;
  end if;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_booking_cancelled on bookings;
create trigger on_booking_cancelled
  after update on bookings
  for each row execute function notify_on_booking_cancelled();

-- 6d. Автообновление updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_profiles_updated_at on profiles;
create trigger set_profiles_updated_at
  before update on profiles
  for each row execute function update_updated_at();

drop trigger if exists set_bookings_updated_at on bookings;
create trigger set_bookings_updated_at
  before update on bookings
  for each row execute function update_updated_at();

-- =============================================================
-- ГОТОВО!
-- Если были «мёртвые» пользователи в auth.users без профилей,
-- выполните также запрос ниже (раскомментируйте):
-- =============================================================
-- insert into profiles (id, full_name, role)
-- select id, coalesce(raw_user_meta_data->>'full_name', email), 'client'
-- from auth.users
-- where id not in (select id from profiles)
-- on conflict (id) do nothing;
