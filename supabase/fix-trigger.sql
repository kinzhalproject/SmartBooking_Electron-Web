-- =============================================================
-- SmartBooking — ФИКС: пересоздание триггера регистрации
-- Выполните этот скрипт в Supabase → SQL Editor → Run
-- =============================================================

-- 1. Убедимся что тип существует
do $$ begin
  create type user_role as enum ('client', 'master', 'admin');
exception when duplicate_object then null;
end $$;

-- 2. Убедимся что таблица profiles существует
create table if not exists profiles (
  id          uuid references auth.users(id) on delete cascade primary key,
  full_name   text         not null default '',
  phone       text,
  role        user_role    not null default 'client',
  is_blocked  boolean      not null default false,
  created_at  timestamptz  not null default now(),
  updated_at  timestamptz  not null default now()
);

-- 3. RLS
alter table profiles enable row level security;

-- Разрешить чтение всем авторизованным
do $$ begin
  create policy "profiles_select_authenticated"
    on profiles for select to authenticated using (true);
exception when duplicate_object then null;
end $$;

-- Разрешить обновление своего профиля
do $$ begin
  create policy "profiles_update_own"
    on profiles for update to authenticated
    using (auth.uid() = id) with check (auth.uid() = id);
exception when duplicate_object then null;
end $$;

-- 4. Безопасная триггерная функция
create or replace function handle_new_user()
returns trigger as $$
declare
  v_role user_role;
  v_name text;
begin
  -- Безопасное получение имени
  v_name := coalesce(new.raw_user_meta_data->>'full_name', '');

  -- Безопасное получение роли с проверкой валидности
  begin
    v_role := (new.raw_user_meta_data->>'role')::user_role;
  exception when others then
    v_role := 'client';
  end;

  -- Если роль null — ставим client
  if v_role is null then
    v_role := 'client';
  end if;

  insert into profiles (id, full_name, role)
  values (new.id, v_name, v_role);

  return new;
end;
$$ language plpgsql security definer;

-- 5. Пересоздать триггер
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ГОТОВО! Теперь регистрация должна работать.
