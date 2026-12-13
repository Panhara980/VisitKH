-- VisitKH × CamDX mock — Supabase / Postgres schema
-- In a real deployment each table lives with its OWNER (MoT, provincial office, MoWRaM, VisitKH)
-- and is only reached through CamDX. For the hackathon they share one database for speed;
-- the app should still read government data through the mock gateway, not these tables directly.

-- Owner: Ministry of Tourism
create table if not exists mot_licences (
  licence_no   text primary key,
  name         text not null,
  category     text not null,          -- hotel | guesthouse | homestay | resort | tour_guide | tour_operator | transport | restaurant
  province     text not null,
  status       text not null check (status in ('ACTIVE','EXPIRED','SUSPENDED')),
  issued_on    date,
  expires_on   date,
  district     text,
  lat          double precision,
  lng          double precision,
  price_usd    numeric,
  price_unit   text,
  vibes        text[],
  languages    text[],
  phone        text,
  description  text
);

-- Public places (no licence needed)
create table if not exists attractions (
  id            text primary key,
  name          text not null,
  type          text,
  lat           double precision,
  lng           double precision,
  entry_fee_usd numeric,
  vibes         text[],
  best_time     text,
  duration_h    numeric,
  note          text
);

-- Owner: Provincial Department of Tourism
create table if not exists events (
  id         text primary key,
  name       text not null,
  "start"    date not null,
  "end"      date not null,
  "time"     text,
  place      text,
  lat        double precision,
  lng        double precision,
  category   text,
  free       boolean,
  price_usd  numeric,
  organiser  text
);

-- Owner: MoWRaM / disaster management
create table if not exists alerts (
  id        text primary key,
  issuer    text,
  "type"    text,
  severity  text,
  area      text,
  "start"   timestamptz,
  "end"     timestamptz,
  advice    text,
  affects   text[]
);

-- Owner: VisitKH. No names, phones or national IDs are stored with a plan.
create table if not exists trip_plans (
  trip_id                    text primary key,
  created_at                 timestamptz default now(),
  province                   text not null,
  start_date                 date not null,
  end_date                   date not null,
  nights                     int,
  group_size                 int not null,
  traveller_type             text,
  origin_province            text,
  budget_usd_per_person_day  numeric,
  vibes                      text[],
  pass_purchased             boolean default false,
  opt_in_share               boolean default true
);
