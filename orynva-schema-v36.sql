-- Orynva v36: monthly targets for each goal. Safe to run more than once.
alter table goals add column if not exists monthly_target numeric;
alter table goals add column if not exists target_start text;
alter table goals add column if not exists target_date text;

create table if not exists goal_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references goals(id) on delete cascade,
  amount numeric not null,
  created_at timestamptz not null default now()
);
alter table goal_log enable row level security;
do $$
declare op text;
begin
  foreach op in array array['select','insert','update','delete'] loop
    execute format('drop policy if exists %I on goal_log', 'own_'||op);
    if op = 'insert' then
      execute format('create policy %I on goal_log for insert with check (auth.uid() = user_id)', 'own_'||op);
    else
      execute format('create policy %I on goal_log for %s using (auth.uid() = user_id)', 'own_'||op, op);
    end if;
  end loop;
end $$;

-- from v35 (safe to repeat)
alter table expenses add column if not exists mpesa_fee numeric default 0;
create table if not exists net_worth_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null,
  total numeric not null,
  updated_at timestamptz not null default now(),
  unique (user_id, month)
);
alter table net_worth_snapshots enable row level security;
do $$
declare op text;
begin
  foreach op in array array['select','insert','update','delete'] loop
    execute format('drop policy if exists %I on net_worth_snapshots', 'own_'||op);
    if op = 'insert' then
      execute format('create policy %I on net_worth_snapshots for insert with check (auth.uid() = user_id)', 'own_'||op);
    else
      execute format('create policy %I on net_worth_snapshots for %s using (auth.uid() = user_id)', 'own_'||op, op);
    end if;
  end loop;
end $$;

-- earlier columns, repeated for safety
alter table investments add column if not exists holds_savings boolean default false;
alter table expenses add column if not exists mpesa_code text;
alter table income   add column if not exists mpesa_code text;
alter table profiles add column if not exists merchant_cats jsonb default '{}'::jsonb;
alter table goals    add column if not exists image text;
alter table profiles add column if not exists savings_image text;
alter table profiles add column if not exists app_wallpaper text;
