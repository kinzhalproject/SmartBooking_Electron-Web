-- =============================================================
-- SmartBooking — Полный скрипт создания БД для Supabase
-- =============================================================
-- Как использовать:
--   1. Откройте проект в Supabase → SQL Editor
--   2. Вставьте весь скрипт целиком и нажмите «Run»
--   3. После выполнения скопируйте URL и anon key
--      из Settings → API и вставьте в файл .env проекта
-- =============================================================

-- ==================== ОЧИСТКА (если пересоздаём) ==============
-- Раскомментируйте строки ниже, если нужно удалить старые таблицы
-- drop trigger if exists on_auth_user_created on auth.users;
-- drop function if exists handle_new_user();
-- drop table if exists notifications cascade;
-- drop table if exists bookings cascade;
-- drop table if exists master_schedule cascade;
-- drop table if exists services cascade;
-- drop table if exists profiles cascade;
-- drop type if exists payment_status;
-- drop type if exists booking_status;
-- drop type if exists user_role;

-- ==================== РАСШИРЕНИЯ =============================
create extension if not exists "uuid-ossp";

-- ==================== ТИПЫ (ENUM) ============================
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

-- =============================================================
-- 1. PROFILES  (расширяет auth.users)
-- =============================================================
create table if not exists profiles (
  id          uuid references auth.users(id) on delete cascade primary key,
  full_name   text         not null,
  phone       text,
  role        user_role    not null default 'client',
  is_blocked  boolean      not null default false,
  created_at  timestamptz  not null default now(),
  updated_at  timestamptz  not null default now()
);

alter table profiles enable row level security;

-- Любой авторизованный пользователь может читать все профили
-- (нужно для списка мастеров и отображения имён)
create policy "profiles_select_authenticated"
  on profiles for select
  to authenticated
  using (true);

-- Пользователь может обновлять свой профиль
create policy "profiles_update_own"
  on profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Админ может обновлять любой профиль (блокировка и т.д.)
create policy "profiles_update_admin"
  on profiles for update
  to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- Триггер: автоматическое создание профиля при регистрации
create or replace function handle_new_user()
returns trigger as $$
declare
  v_role text;
  v_final_role user_role;
  v_name text;
begin
  v_name := '';
  if new.raw_user_meta_data is not null then
    v_name := coalesce(new.raw_user_meta_data->>'full_name', '');
  end if;

  v_final_role := 'client';
  if new.raw_user_meta_data is not null then
    v_role := new.raw_user_meta_data->>'role';
    if v_role in ('client', 'master', 'admin') then
      v_final_role := v_role::user_role;
    end if;
  end if;

  insert into public.profiles (id, full_name, role)
  values (new.id, v_name, v_final_role)
  on conflict (id) do nothing;

  return new;
exception when others then
  raise warning 'handle_new_user failed for %: %', new.id, sqlerrm;
  return new;
end;
$$ language plpgsql security definer;

-- Удаляем старый триггер если есть, и создаём новый
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- =============================================================
-- 2. SERVICES  (услуги, создаются мастерами)
-- =============================================================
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

alter table services enable row level security;

-- Все авторизованные пользователи видят активные услуги
create policy "services_select_active"
  on services for select
  to authenticated
  using (is_active = true or auth.uid() = master_id);

-- Мастер создаёт свои услуги
create policy "services_insert_master"
  on services for insert
  to authenticated
  with check (auth.uid() = master_id);

-- Мастер обновляет свои услуги
create policy "services_update_master"
  on services for update
  to authenticated
  using (auth.uid() = master_id)
  with check (auth.uid() = master_id);

-- Мастер удаляет свои услуги
create policy "services_delete_master"
  on services for delete
  to authenticated
  using (auth.uid() = master_id);

-- =============================================================
-- 3. MASTER_SCHEDULE  (рабочие часы мастера)
-- =============================================================
create table if not exists master_schedule (
  id           uuid     primary key default uuid_generate_v4(),
  master_id    uuid     not null references profiles(id) on delete cascade,
  day_of_week  integer  not null check (day_of_week between 0 and 6), -- 0=Пн, 6=Вс
  start_time   time     not null,
  end_time     time     not null,
  is_active    boolean  not null default true
);

alter table master_schedule enable row level security;

-- Все видят расписание (нужно клиентам при записи)
create policy "schedule_select_all"
  on master_schedule for select
  to authenticated
  using (true);

-- Мастер создаёт своё расписание
create policy "schedule_insert_master"
  on master_schedule for insert
  to authenticated
  with check (auth.uid() = master_id);

-- Мастер обновляет своё расписание
create policy "schedule_update_master"
  on master_schedule for update
  to authenticated
  using (auth.uid() = master_id)
  with check (auth.uid() = master_id);

-- Мастер удаляет своё расписание
create policy "schedule_delete_master"
  on master_schedule for delete
  to authenticated
  using (auth.uid() = master_id);

-- =============================================================
-- 4. BOOKINGS  (записи клиентов)
-- =============================================================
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

alter table bookings enable row level security;

-- Клиент видит свои записи
create policy "bookings_select_client"
  on bookings for select
  to authenticated
  using (auth.uid() = client_id);

-- Мастер видит записи к себе
create policy "bookings_select_master"
  on bookings for select
  to authenticated
  using (auth.uid() = master_id);

-- Админ видит все записи
create policy "bookings_select_admin"
  on bookings for select
  to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- Клиент создаёт запись (только на себя)
create policy "bookings_insert_client"
  on bookings for insert
  to authenticated
  with check (auth.uid() = client_id);

-- Клиент может обновлять свою запись (отмена)
create policy "bookings_update_client"
  on bookings for update
  to authenticated
  using (auth.uid() = client_id);

-- Мастер может обновлять записи к себе (подтверждение, завершение, оплата)
create policy "bookings_update_master"
  on bookings for update
  to authenticated
  using (auth.uid() = master_id);

-- Админ может обновлять любые записи
create policy "bookings_update_admin"
  on bookings for update
  to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- Индекс для быстрого поиска записей по дате и мастеру
create index if not exists idx_bookings_master_date
  on bookings (master_id, booking_date);

create index if not exists idx_bookings_client
  on bookings (client_id);

-- =============================================================
-- 5. NOTIFICATIONS  (уведомления)
-- =============================================================
create table if not exists notifications (
  id          uuid         primary key default uuid_generate_v4(),
  user_id     uuid         not null references profiles(id) on delete cascade,
  title       text         not null,
  message     text         not null,
  is_read     boolean      not null default false,
  created_at  timestamptz  not null default now()
);

alter table notifications enable row level security;

-- Пользователь видит свои уведомления
create policy "notifications_select_own"
  on notifications for select
  to authenticated
  using (auth.uid() = user_id);

-- Пользователь обновляет свои уведомления (отметка прочитано)
create policy "notifications_update_own"
  on notifications for update
  to authenticated
  using (auth.uid() = user_id);

-- Система (или админ через service_role) создаёт уведомления
-- Для вставки из клиента разрешаем любому авторизованному
create policy "notifications_insert_authenticated"
  on notifications for insert
  to authenticated
  with check (true);

-- =============================================================
-- 6. ФУНКЦИЯ: автоуведомление при новой записи
-- =============================================================
create or replace function notify_on_new_booking()
returns trigger as $$
declare
  v_service_name text;
  v_client_name  text;
begin
  select name into v_service_name from services where id = new.service_id;
  select full_name into v_client_name from profiles where id = new.client_id;

  -- Уведомление мастеру
  insert into notifications (user_id, title, message)
  values (
    new.master_id,
    'Новая запись',
    'Клиент ' || v_client_name || ' записался на «' || v_service_name
      || '» на ' || to_char(new.booking_date, 'DD.MM.YYYY')
      || ' в ' || to_char(new.start_time, 'HH24:MI')
  );

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_booking_created on bookings;
create trigger on_booking_created
  after insert on bookings
  for each row execute function notify_on_new_booking();

-- =============================================================
-- 7. ФУНКЦИЯ: автоуведомление при отмене записи
-- =============================================================
create or replace function notify_on_booking_cancelled()
returns trigger as $$
declare
  v_service_name text;
begin
  if old.status <> 'cancelled' and new.status = 'cancelled' then
    select name into v_service_name from services where id = new.service_id;

    -- Уведомление мастеру, если отменил клиент
    if auth.uid() = new.client_id then
      insert into notifications (user_id, title, message)
      values (
        new.master_id,
        'Запись отменена',
        'Клиент отменил запись на «' || v_service_name
          || '» на ' || to_char(new.booking_date, 'DD.MM.YYYY')
      );
    end if;

    -- Уведомление клиенту, если отменил мастер
    if auth.uid() = new.master_id then
      insert into notifications (user_id, title, message)
      values (
        new.client_id,
        'Запись отменена мастером',
        'Мастер отменил вашу запись на «' || v_service_name
          || '» на ' || to_char(new.booking_date, 'DD.MM.YYYY')
      );
    end if;
  end if;

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_booking_cancelled on bookings;
create trigger on_booking_cancelled
  after update on bookings
  for each row execute function notify_on_booking_cancelled();

-- =============================================================
-- 8. ФУНКЦИЯ: updated_at автообновление
-- =============================================================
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
-- ГОТОВО! Теперь скопируйте URL и anon key:
--   Supabase Dashboard → Settings → API
-- и вставьте в файл .env вашего проекта:
--   VITE_SUPABASE_URL=https://xxxxx.supabase.co
--   VITE_SUPABASE_ANON_KEY=eyJhbG...
-- =============================================================
