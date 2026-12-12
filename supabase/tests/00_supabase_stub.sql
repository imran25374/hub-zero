-- A stand-in for the parts of Supabase the migrations rely on, so they can be
-- applied and tested on a plain local Postgres (16 or 17):
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/00_supabase_stub.sql
--   for f in supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -f "$f"; done
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/<test>.sql
-- Never run this against the real project.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

grant usage on schema public to anon, authenticated, service_role;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text);

-- Supabase reads the signed-in user from the request's JWT; tests set it with
-- set_config('request.jwt.claim.sub', '<uuid>', true).
create function auth.uid() returns uuid
language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated, service_role;

create schema storage;
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean,
  file_size_limit bigint,
  allowed_mime_types text[]
);

-- Test helpers, callable by every role and run with the caller's rights.
create schema test;
grant usage on schema test to anon, authenticated, service_role;

create function test.expect_error(p_sql text, p_like text, p_label text) returns void
language plpgsql as $$
begin
  execute p_sql;
  raise exception 'FAIL %: expected an error like "%", but it succeeded', p_label, p_like;
exception when others then
  if sqlerrm like 'FAIL %' then raise; end if;
  if sqlerrm not like p_like then
    raise exception 'FAIL %: expected an error like "%", got "%"', p_label, p_like, sqlerrm;
  end if;
  raise notice 'ok   %', p_label;
end;
$$;

create function test.expect_rows(p_sql text, p_count bigint, p_label text) returns void
language plpgsql as $$
declare v_count bigint;
begin
  execute 'select count(*) from (' || p_sql || ') q' into v_count;
  if v_count <> p_count then
    raise exception 'FAIL %: expected % rows, got %', p_label, p_count, v_count;
  end if;
  raise notice 'ok   %', p_label;
end;
$$;

-- Runs a write and checks how many rows it changed (RLS hides rows silently).
create function test.expect_changed(p_sql text, p_count bigint, p_label text) returns void
language plpgsql as $$
declare v_count bigint;
begin
  execute p_sql;
  get diagnostics v_count = row_count;
  if v_count <> p_count then
    raise exception 'FAIL %: expected % rows changed, got %', p_label, p_count, v_count;
  end if;
  raise notice 'ok   %', p_label;
end;
$$;

grant execute on all functions in schema test to anon, authenticated, service_role;
