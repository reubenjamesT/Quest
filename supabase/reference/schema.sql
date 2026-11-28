-- Reference Postgres schema equivalent to what the app stores in the Make KV table.
-- The running app uses the KV store (Make-managed); use this if you move to real tables.

create type thesis_status as enum ('active', 'archived');
create type file_status   as enum ('accessible', 'missing', 'error');

create table theses (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  author        text not null,
  discipline    text not null,
  year          int  not null check (year between 1900 and 2100),
  abstract      text not null default '',
  keywords      text[] not null default '{}',
  file_path     text not null,                    -- key inside the private Storage bucket
  file_name     text not null,
  file_size     bigint not null,
  status        thesis_status not null default 'active',   -- archive = flip this, never delete
  archived_at   timestamptz,
  file_status   file_status not null default 'accessible', -- result of the last check
  check_detail  text,
  last_checked  timestamptz,
  created_at    timestamptz not null default now()
);
create index on theses (status, year desc);

alter table theses enable row level security;
-- Public visitors may read active theses only.
create policy "public reads active" on theses for select using (status = 'active');
-- Administrators (app_metadata.role = 'admin') can do everything.
create policy "admins manage" on theses for all
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Hourly scheduler tick (needs pg_cron + pg_net). The function itself decides whether a
-- check is due from the saved schedule. Set the CRON_SECRET function secret first.
-- select cron.schedule('thesis-file-check', '0 * * * *',
--   $$ select net.http_post('https://<project>.supabase.co/functions/v1/make-server-23654ec3/cron/run',
--        headers := '{"x-cron-secret":"<CRON_SECRET>"}'::jsonb) $$);
