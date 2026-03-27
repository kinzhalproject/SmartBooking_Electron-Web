<div align="center">

# 📅 SmartBooking

### Убираем посредников. Соединяем мастеров и клиентов напрямую.

[![Electron](https://img.shields.io/badge/Electron-41-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

<br/>

**SmartBooking** — это десктопная АИС, которая делает частные услуги доступными для каждого.  
Мастера получают бесплатную платформу. Клиенты получают удобную запись в один клик.  
Без комиссий. Без посредников. Без боли.

<br/>

<img src="https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/calendar-check.svg" width="120" alt="SmartBooking Icon"/>

</div>

---

## 🔥 Проблема

Частные мастера (парикмахеры, массажисты, репетиторы, фотографы) тратят **до 30% дохода** на агрегаторы и площадки бронирования. Клиенты переплачивают за посредников.

## 💡 Решение

SmartBooking — **бесплатная open-source система** для прямого взаимодействия мастеров и клиентов:

| Было | Стало |
|:---:|:---:|
| 💸 Комиссии 15-30% | ✅ **0% комиссий** |
| 📱 Разные чаты и мессенджеры | ✅ **Единое приложение** |
| 📝 Бумажные записи | ✅ **Автоматизация** |
| ❌ Забытые встречи | ✅ **Уведомления** |
| 🔒 Привязка к платформе | ✅ **Open Source** |

---

## 🏗️ Архитектура

```
┌─────────────────────────────────────────────────────┐
│                   SmartBooking.exe                    │
│  ┌────────────────────────────────────────────────┐  │
│  │              Electron Shell (v41)              │  │
│  │  ┌──────────────────────────────────────────┐  │  │
│  │  │         React 19 + TypeScript            │  │  │
│  │  │  ┌────────┐ ┌──────────┐ ┌───────────┐  │  │  │
│  │  │  │ Router │ │ AuthCtx  │ │  Pages    │  │  │  │
│  │  │  │(Hash)  │ │(Supabase)│ │(12 views) │  │  │  │
│  │  │  └────────┘ └──────────┘ └───────────┘  │  │  │
│  │  └──────────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────┘
                       │ HTTPS
              ┌────────▼────────┐
              │    Supabase     │
              │  ┌────────────┐ │
              │  │ PostgreSQL │ │
              │  │   + RLS    │ │
              │  └────────────┘ │
              │  ┌────────────┐ │
              │  │  Auth API  │ │
              │  └────────────┘ │
              │  ┌────────────┐ │
              │  │  Triggers  │ │
              │  │ (auto-     │ │
              │  │  notify)   │ │
              │  └────────────┘ │
              └─────────────────┘
```

### Стек технологий

| Слой | Технология | Назначение |
|------|-----------|------------|
| **Desktop** | Electron 41 | Обёртка для Windows |
| **Frontend** | React 19 + TypeScript | Компонентный UI |
| **Сборка** | Vite 8 | Молниеносный HMR + бандлинг |
| **Роутинг** | React Router v7 (Hash) | Навигация для `file://` протокола |
| **Backend** | Supabase | PostgreSQL + Auth + RLS + Realtime |
| **Иконки** | Lucide React | 1000+ SVG иконок |
| **Даты** | date-fns | Лёгкая работа с датами |

---

## 👥 Три роли — три мира

### 🙋 Клиент
> Запись на услугу за 30 секунд

- Выбор мастера из каталога
- Умный визард: мастер → услуга → дата → время
- Интерактивный календарь с проверкой занятости
- Мои записи с возможностью отмены
- Push-уведомления о статусе

### ✂️ Мастер
> Полный контроль над бизнесом

- CRUD управление каталогом услуг
- Настройка недельного расписания
- Подтверждение / завершение записей
- Финансовая панель с трекингом оплат
- Автоматические уведомления о новых клиентах

### 🛡️ Администратор
> CRM-панель всей системы

- Таблица всех пользователей с фильтрами
- Блокировка / разблокировка аккаунтов
- Просмотр всех записей в системе
- Статистика и аналитика
- Системные настройки

---

## 📂 Структура проекта

```
smart-booking/
├── electron/
│   └── main.cjs              # Electron main process
├── src/
│   ├── components/
│   │   └── AppLayout.tsx      # Sidebar + role-based navigation
│   ├── contexts/
│   │   └── AuthContext.tsx     # Auth state + profile sync
│   ├── lib/
│   │   ├── constants.ts       # Shared labels & enums
│   │   ├── database.types.ts  # TypeScript interfaces
│   │   └── supabase.ts        # Supabase client init
│   ├── pages/
│   │   ├── AuthPage.tsx       # Login / Register
│   │   ├── DashboardPage.tsx  # Role-aware dashboard
│   │   ├── BookingPage.tsx    # 4-step booking wizard
│   │   ├── MyBookingsPage.tsx # Client bookings
│   │   ├── ServicesPage.tsx   # Master CRUD services
│   │   ├── SchedulePage.tsx   # Weekly schedule editor
│   │   ├── MasterBookingsPage # Manage client bookings
│   │   ├── PaymentsPage.tsx   # Payment tracking
│   │   ├── AdminUsersPage.tsx # User management CRM
│   │   ├── AdminBookingsPage  # All bookings overview
│   │   ├── AdminSettingsPage  # System settings
│   │   └── NotificationsPage  # Notification center
│   ├── App.tsx                # Router + RoleGuard
│   ├── main.tsx               # Entry point
│   └── index.css              # Design system (CSS vars)
├── supabase/
│   ├── schema.sql             # Full DB schema
│   └── fix-database.sql       # Migration scripts
├── .env.example               # Environment template
└── package.json               # Dependencies & build config
```

---

## 🚀 Быстрый старт

### Предварительные требования

- **Node.js** 18+ 
- **npm** 8+
- Аккаунт [Supabase](https://supabase.com) (бесплатный)

### 1. Клонирование

```bash
git clone https://github.com/your-username/smart-booking.git
cd smart-booking
npm install
```

### 2. Настройка Supabase

1. Создайте проект на [supabase.com](https://supabase.com)
2. Откройте **SQL Editor** → выполните `supabase/schema.sql`
3. **Authentication** → **Providers** → **Email** → выключите **"Confirm email"**
4. Скопируйте **URL** и **anon key** из **Settings** → **API**

### 3. Переменные окружения

```bash
cp .env.example .env
```

Заполните `.env`:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Запуск

```bash
# Веб-версия (разработка)
npm run dev

# Десктоп (разработка)  
npm run electron:dev

# Сборка Windows EXE
npm run build && npx electron-builder --win
```

Установщик и портативная версия появятся в папке `out/`.

---

## 🗄️ База данных

### ER-диаграмма

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────┐
│  auth.users  │     │   profiles   │     │  master_schedule  │
│──────────────│     │──────────────│     │──────────────────│
│ id (PK)      │────▶│ id (PK, FK)  │◀────│ master_id (FK)   │
│ email        │     │ full_name    │     │ day_of_week      │
│ encrypted_pw │     │ phone        │     │ start_time       │
│ user_meta    │     │ role         │     │ end_time         │
└──────────────┘     │ is_blocked   │     │ is_active        │
                     └──────┬───────┘     └──────────────────┘
                            │
              ┌─────────────┼─────────────┐
              │             │             │
              ▼             ▼             ▼
       ┌────────────┐ ┌──────────┐ ┌──────────────┐
       │  bookings  │ │ services │ │notifications │
       │────────────│ │──────────│ │──────────────│
       │ id (PK)    │ │ id (PK)  │ │ id (PK)      │
       │ client_id  │ │ master_id│ │ user_id (FK) │
       │ master_id  │ │ name     │ │ title        │
       │ service_id │ │ price    │ │ message      │
       │ booking_dt │ │ duration │ │ is_read      │
       │ start_time │ │ is_active│ └──────────────┘
       │ end_time   │ └──────────┘
       │ status     │
       │ payment_st │
       │ total_price│
       └────────────┘
```

### Безопасность (RLS)

Row Level Security включён на всех таблицах:
- **Клиент** видит только свои записи
- **Мастер** видит только записи своих клиентов
- **Администратор** видит всё
- Триггеры автоматически создают профили и рассылают уведомления

---

## 🎨 Дизайн-система

Приложение использует CSS Custom Properties для единообразного дизайна:

```css
--primary:       #6366f1   /* Indigo */
--success:       #22c55e   /* Green */
--warning:       #f59e0b   /* Amber */
--danger:        #ef4444   /* Red */
--bg-sidebar:    #1e1b4b   /* Dark indigo */
```

**Компоненты:** Cards, Badges, Buttons (6 вариантов), Forms, Tables, Calendar, Time Slots, Modals, Alerts, Stats Grid

---

## 📋 Системные требования

| Параметр | Минимум |
|----------|---------|
| ОС | Windows 10+ (x64) |
| ОЗУ | 4 ГБ |
| Диск | 200 МБ |
| Сеть | Интернет (Supabase) |
| Дисплей | 1280×720 |

---

## 🤝 Миссия

> **Каждый мастер заслуживает прямой доступ к клиентам без комиссий.**

SmartBooking — это не просто приложение. Это движение за демократизацию частных услуг. Мы верим, что парикмахер из маленького города заслуживает тех же инструментов, что и сетевой салон.

**Бесплатно. Навсегда. Open Source.**

---

## 📄 Лицензия

MIT — делайте что хотите. Но если заработаете миллиард — угостите кофе ☕
