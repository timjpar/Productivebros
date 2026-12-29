-- Safe to run on every deploy.
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  google_sub text not null unique,
  email text not null,
  name text not null,
  image text,
  created_at timestamptz not null default now()
);
create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'UTC',
  invite_code text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists memberships (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  goals_per_week int not null default 3 check (goals_per_week between 1 and 10),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists memberships_user on memberships(user_id);
create table if not exists email_invites (
  group_id uuid not null references groups(id) on delete cascade,
  email text not null,
  invited_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (group_id, email)
);
create index if not exists email_invites_email on email_invites(email);
create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  week date not null,
  title text not null,
  category text not null,
  done boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);
alter table goals add column if not exists optional boolean not null default false;
create index if not exists goals_board on goals(group_id, week, user_id);
