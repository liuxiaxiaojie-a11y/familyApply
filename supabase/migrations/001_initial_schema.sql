-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_cron";

-- ============================================================
-- FAMILIES
-- ============================================================
create table families (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
create table profiles (
  id          uuid primary key references auth.users on delete cascade,
  family_id   uuid references families(id) on delete set null,
  display_name text not null default '',
  color       text not null default '#6366f1',  -- per-member colour
  avatar_url  text,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Automatically create a profile row on signup
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ============================================================
-- INVITATIONS
-- ============================================================
create table invitations (
  id          uuid primary key default uuid_generate_v4(),
  family_id   uuid not null references families(id) on delete cascade,
  token       text not null unique default encode(gen_random_bytes(16), 'hex'),
  created_by  uuid not null references profiles(id) on delete cascade,
  expires_at  timestamptz not null default (now() + interval '7 days'),
  used_at     timestamptz,
  used_by     uuid references profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- EVENTS
-- ============================================================
create table events (
  id              uuid primary key default uuid_generate_v4(),
  family_id       uuid not null references families(id) on delete cascade,
  created_by      uuid not null references profiles(id) on delete cascade,
  title           text not null,
  description     text,
  start_at        timestamptz not null,
  end_at          timestamptz not null,
  all_day         boolean not null default false,
  color           text,                   -- override member colour
  location        text,
  -- Recurring
  recurrence_rule text,                   -- RRULE string e.g. "FREQ=WEEKLY;BYDAY=MO"
  recurrence_end  timestamptz,
  parent_event_id uuid references events(id) on delete cascade, -- for exceptions
  is_exception    boolean not null default false,
  exception_date  timestamptz,            -- original occurrence date being overridden
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Attendees (which family members this event applies to)
create table event_attendees (
  event_id    uuid not null references events(id) on delete cascade,
  profile_id  uuid not null references profiles(id) on delete cascade,
  primary key (event_id, profile_id)
);

-- ============================================================
-- ITEMS / CHECKLIST (持ち物・メモ)
-- ============================================================
create table event_items (
  id          uuid primary key default uuid_generate_v4(),
  event_id    uuid not null references events(id) on delete cascade,
  label       text not null,
  checked     boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- PUSH NOTIFICATION SUBSCRIPTIONS
-- ============================================================
create table push_subscriptions (
  id          uuid primary key default uuid_generate_v4(),
  profile_id  uuid not null references profiles(id) on delete cascade,
  endpoint    text not null,
  p256dh      text not null,
  auth        text not null,
  created_at  timestamptz not null default now(),
  unique (profile_id, endpoint)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Helper: get current user's family_id
create or replace function current_family_id()
returns uuid language sql stable security definer as $$
  select family_id from profiles where id = auth.uid()
$$;

-- families
alter table families enable row level security;
create policy "family members can read their family"
  on families for select using (id = current_family_id());
create policy "admin can update family"
  on families for update using (id = current_family_id());

-- profiles
alter table profiles enable row level security;
create policy "profiles: read same family"
  on profiles for select using (
    family_id = current_family_id() or id = auth.uid()
  );
create policy "profiles: update own"
  on profiles for update using (id = auth.uid());

-- invitations
alter table invitations enable row level security;
create policy "invitations: read by token (any authed user)"
  on invitations for select using (auth.uid() is not null);
create policy "invitations: insert by admin of that family"
  on invitations for insert with check (
    family_id = current_family_id() and
    exists (select 1 from profiles where id = auth.uid() and is_admin = true)
  );

-- events
alter table events enable row level security;
create policy "events: read family events"
  on events for select using (family_id = current_family_id());
create policy "events: insert as family member"
  on events for insert with check (family_id = current_family_id());
create policy "events: update own or admin"
  on events for update using (
    family_id = current_family_id() and (
      created_by = auth.uid() or
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    )
  );
create policy "events: delete own or admin"
  on events for delete using (
    family_id = current_family_id() and (
      created_by = auth.uid() or
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    )
  );

-- event_attendees
alter table event_attendees enable row level security;
create policy "attendees: read family events"
  on event_attendees for select using (
    exists (select 1 from events e where e.id = event_id and e.family_id = current_family_id())
  );
create policy "attendees: manage own events"
  on event_attendees for all using (
    exists (select 1 from events e where e.id = event_id and e.family_id = current_family_id())
  );

-- event_items
alter table event_items enable row level security;
create policy "items: read via family event"
  on event_items for select using (
    exists (select 1 from events e where e.id = event_id and e.family_id = current_family_id())
  );
create policy "items: manage via family event"
  on event_items for all using (
    exists (select 1 from events e where e.id = event_id and e.family_id = current_family_id())
  );

-- push_subscriptions
alter table push_subscriptions enable row level security;
create policy "push: own subscriptions"
  on push_subscriptions for all using (profile_id = auth.uid());

-- ============================================================
-- REALTIME
-- ============================================================
alter publication supabase_realtime add table events;
alter publication supabase_realtime add table event_items;
alter publication supabase_realtime add table profiles;
