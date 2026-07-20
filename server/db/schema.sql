-- Mida Power OCPP Platform — Supabase schema (Phase 1)
-- Run this once in the Supabase SQL editor for a fresh project.

create table if not exists customers (
  id              uuid primary key default gen_random_uuid(),
  customer_id     text unique not null,          -- short slug, e.g. "en-sit"
  name            text not null,                 -- "EN-SIT"
  contact_name    text,
  email           text,
  phone           text,
  address         text,
  status          text default 'active',         -- active | inactive | prospect
  notes           text,
  created_at      timestamptz default now()
);

create table if not exists chargers (
  id                uuid primary key default gen_random_uuid(),
  charger_id        text unique not null,        -- OCPP chargePointIdentifier (e.g. "MP-UNIT-001")
  vendor            text,                         -- from BootNotification
  model             text,                         -- from BootNotification
  serial_number     text,
  firmware_version  text,
  status            text default 'offline',       -- online | offline | charging | faulted
  last_heartbeat    timestamptz,
  last_seen         timestamptz,
  connector_count   int default 1,
  location_label    text,                         -- human label, e.g. "EN-SIT Depot — Rome"
  customer_id       text references customers(customer_id),
  notes             text,
  created_at        timestamptz default now()
);

create table if not exists sessions (
  id              uuid primary key default gen_random_uuid(),
  charger_id      text references chargers(charger_id),
  transaction_id  int,
  connector_id    int,
  id_tag          text,                          -- RFID or free charge tag
  start_time      timestamptz,
  stop_time       timestamptz,
  energy_kwh      numeric(10,3),
  stop_reason     text,
  created_at      timestamptz default now()
);

create table if not exists meter_values (
  id              uuid primary key default gen_random_uuid(),
  charger_id      text references chargers(charger_id),
  transaction_id  int,
  timestamp       timestamptz,
  measurand       text,                          -- Energy.Active.Import.Register, Power.Active.Import, etc.
  value           numeric,
  unit            text,
  context         text,
  created_at      timestamptz default now()
);

create table if not exists ocpp_logs (
  id              uuid primary key default gen_random_uuid(),
  charger_id      text,
  direction       text,                          -- 'incoming' | 'outgoing'
  message_type    int,                           -- 2=Call, 3=CallResult, 4=CallError
  action          text,
  message_id      text,
  payload         jsonb,
  created_at      timestamptz default now()
);

create table if not exists firmware_updates (
  id              uuid primary key default gen_random_uuid(),
  charger_id      text references chargers(charger_id),
  firmware_url    text,
  requested_at    timestamptz,
  status          text default 'pending',       -- pending | downloading | downloaded | installed | failed
  status_updated  timestamptz,
  notes           text
);

create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text,
  role        text default 'viewer',            -- admin | operator | viewer
  created_at  timestamptz default now()
);

create table if not exists charger_assignments (
  user_id     uuid references auth.users(id) on delete cascade,
  charger_id  text references chargers(charger_id) on delete cascade,
  primary key (user_id, charger_id)
);

create table if not exists issues (
  id              uuid primary key default gen_random_uuid(),
  charger_id      text references chargers(charger_id),
  category        text,                          -- charger | operations | other
  title           text,
  description     text,
  priority        text default 'medium',         -- low | medium | high
  status          text default 'open',           -- open | in_progress | resolved | closed
  reporter_name   text,
  photo_url       text,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create table if not exists issue_settings (
  id              uuid primary key default gen_random_uuid(),
  low_enabled     boolean default false,
  medium_enabled  boolean default true,
  high_enabled    boolean default true,
  low_emails      text[] default '{}',
  medium_emails   text[] default '{}',
  high_emails     text[] default '{}'
);

-- Not part of the original table list in the brief, but required by the "RFID Tags" nav page
-- and routes/rfid.js REST API, both explicitly in the Phase 1 scope. Authorize still accepts
-- every tag in Phase 1 (this is a reference/record-keeping list, not an enforced allowlist yet).
create table if not exists rfid_tags (
  id              uuid primary key default gen_random_uuid(),
  id_tag          text unique not null,
  label           text,
  status          text default 'active',        -- active | blocked
  customer_id     text references customers(customer_id),
  notes           text,
  created_at      timestamptz default now()
);

create table if not exists notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  title       text,
  body        text,
  read        boolean default false,
  created_at  timestamptz default now()
);

-- Seed the first customer
insert into customers (customer_id, name, contact_name, status, notes)
values ('en-sit', 'EN-SIT', null, 'active', 'Public bus operator, Italy. Recharges electric buses on Primecom-manufactured chargers.')
on conflict (customer_id) do nothing;

-- Seed a single-row issue_settings config (the app expects exactly one row)
insert into issue_settings (low_enabled, medium_enabled, high_enabled)
select false, true, true
where not exists (select 1 from issue_settings);
