create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  amount numeric(12,2) not null,
  category text not null,
  date timestamptz not null,
  type text not null check (type in ('income', 'expense')),
  description text not null,
  note text,
  is_recurring boolean not null default false,
  recurring_interval text not null default 'none' check (recurring_interval in ('none', 'monthly')),
  created_at timestamptz not null default now()
);

create table if not exists budgets (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  category text not null,
  limit_amount numeric(12,2) not null,
  period text not null default 'monthly' check (period in ('monthly')),
  created_at timestamptz not null default now(),
  unique (user_id, category, period)
);

create index if not exists idx_transactions_user_date on transactions (user_id, date desc);
create index if not exists idx_transactions_user_category on transactions (user_id, category);
create index if not exists idx_budgets_user on budgets (user_id);
