-- Schema v12: the LinkHub product foundation (Stage 4, Sprint 1).
--
-- Until now every hub was written with the secret key (Hub Zero has one owner,
-- and Claude loads its content). From here a signed-in person builds their own
-- hub, so they write their own rows through the public API, and row-level
-- security decides what they may touch:
--
--   * claim_hub() is the only way to create a hub: it checks the name (format,
--     reserved list, not taken), allows one hub per account for now (the free
--     tier), and makes the caller its owner, all in one step.
--   * A hub's owners and editors (hub_members) can read their hub even while it
--     is unpublished, change its content columns, and add, change or remove its
--     sections, links and profile entries. They cannot rename the hub, move
--     click counts, or touch anyone else's hub.
--   * Everything the database already enforces (affiliate disclosure, http(s)
--     or mailto links only, https images, the five layouts, no Amazon links in
--     profile entries) now applies to every user automatically.
--   * links.embed_provider / embed_id: a public post shown on the page (an
--     Instagram reel, a YouTube video). The site renders each provider's player
--     itself; no third-party HTML is ever stored.
--
-- Visitors' access is unchanged: published content only.

-- ---------------------------------------------------------------------------
-- Reserved usernames: names nobody can claim (site routes, generic words).
-- Read only by claim_hub() and the secret key.
-- ---------------------------------------------------------------------------

create table public.reserved_usernames (
  username   text primary key check (username ~ '^[a-z0-9](?:[a-z0-9_-]{0,28}[a-z0-9])?$'),
  reason     text not null default 'route' check (reason in ('route', 'generic', 'brand', 'person', 'abuse')),
  created_at timestamptz not null default now()
);

comment on table public.reserved_usernames is 'Usernames nobody can claim: site routes, generic words, protected brands and people. Checked by claim_hub().';

revoke all on table public.reserved_usernames from anon, authenticated;
grant select, insert, update, delete on table public.reserved_usernames to service_role;
alter table public.reserved_usernames enable row level security;
-- No policies: only claim_hub() (security definer) and the secret key read it.

insert into public.reserved_usernames (username, reason) values
  -- Routes of the site, now and planned.
  ('u', 'route'), ('h', 'route'), ('go', 'route'), ('api', 'route'), ('edit', 'route'),
  ('start', 'route'), ('sign-in', 'route'), ('signin', 'route'), ('sign-up', 'route'),
  ('signup', 'route'), ('login', 'route'), ('logout', 'route'), ('sign-out', 'route'),
  ('settings', 'route'), ('account', 'route'), ('admin', 'route'), ('planner', 'route'),
  ('pricing', 'route'), ('about', 'route'), ('help', 'route'), ('support', 'route'),
  ('terms', 'route'), ('privacy', 'route'), ('blog', 'route'), ('www', 'route'),
  ('app', 'route'), ('dashboard', 'route'), ('new', 'route'), ('explore', 'route'),
  ('discover', 'route'), ('search', 'route'), ('static', 'route'), ('assets', 'route'),
  ('media', 'route'), ('robots', 'route'), ('sitemap', 'route'), ('favicon', 'route'),
  ('docs', 'route'), ('legal', 'route'), ('status', 'route'), ('billing', 'route'),
  ('checkout', 'route'), ('import', 'route'), ('invite', 'route'), ('tires', 'route'),
  -- Words that would mislead visitors if someone owned them.
  ('linkhub', 'generic'), ('link-hub', 'generic'), ('official', 'generic'), ('team', 'generic'),
  ('staff', 'generic'), ('security', 'generic'), ('abuse', 'generic'), ('report', 'generic'),
  ('contact', 'generic'), ('info', 'generic'), ('mail', 'generic'), ('email', 'generic'),
  ('root', 'generic'), ('null', 'generic'), ('undefined', 'generic'), ('home', 'generic'),
  ('index', 'generic'), ('me', 'generic'), ('you', 'generic'), ('user', 'generic'),
  ('users', 'generic'), ('profile', 'generic'), ('hub', 'generic'), ('hubs', 'generic'),
  ('test', 'generic'), ('example', 'generic')
on conflict (username) do nothing;

-- ---------------------------------------------------------------------------
-- hub_members: editors as well as owners
-- ---------------------------------------------------------------------------

alter table public.hub_members drop constraint hub_members_role_check;
alter table public.hub_members
  add constraint hub_members_role_check check (role in ('owner', 'editor'));

comment on table public.hub_members is 'Who runs a hub: owners and editors. Rows are made by claim_hub() or with the secret key.';

-- ---------------------------------------------------------------------------
-- links: public posts shown on the page
-- ---------------------------------------------------------------------------

alter table public.links
  add column embed_provider text check (embed_provider in (
    'instagram', 'youtube', 'tiktok', 'vimeo', 'spotify',
    'facebook', 'threads', 'pinterest', 'soundcloud', 'x'
  )),
  add column embed_id text check (embed_id ~ '^[A-Za-z0-9_:-]{1,200}$'),
  add constraint links_embed_pair check ((embed_provider is null) = (embed_id is null));

comment on column public.links.embed_provider is 'Set when the link is a public post shown on the page (the site renders the provider''s player). Null for an ordinary link.';
comment on column public.links.embed_id is 'The post''s id at the provider (YouTube video id, Instagram shortcode, TikTok video id, Spotify type:id). Set with embed_provider.';

-- ---------------------------------------------------------------------------
-- Owners and editors read their own hub, published or not
-- (policies are combined with OR, so visitors' policies are unchanged)
-- ---------------------------------------------------------------------------

create policy "Members read their own hub"
  on public.hubs for select to authenticated
  using (exists (
    select 1 from public.hub_members m
    where m.hub_id = hubs.id and m.user_id = (select auth.uid())
  ));

-- Changing a hub's content. Which columns can change is set by the grant below.
create policy "Members update their own hub"
  on public.hubs for update to authenticated
  using (exists (
    select 1 from public.hub_members m
    where m.hub_id = hubs.id and m.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.hub_members m
    where m.hub_id = hubs.id and m.user_id = (select auth.uid())
  ));

-- Not username (renaming goes through a checked function later), not ids or timestamps.
grant update (display_name, identity_statement, profile_image_url, cover_image_url,
              theme_id, layout_id, social_links, is_published)
  on table public.hubs to authenticated;

create policy "Members manage their hub's sections"
  on public.sections for all to authenticated
  using (exists (
    select 1 from public.hub_members m
    where m.hub_id = sections.hub_id and m.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.hub_members m
    where m.hub_id = sections.hub_id and m.user_id = (select auth.uid())
  ));

grant insert, update, delete on table public.sections to authenticated;

-- A link belongs to a member's hub through its section. The sections subquery
-- sees the member's unpublished sections through the policy above.
create policy "Members manage their hub's links"
  on public.links for all to authenticated
  using (exists (
    select 1 from public.sections s
    join public.hub_members m on m.hub_id = s.hub_id
    where s.id = links.section_id and m.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.sections s
    join public.hub_members m on m.hub_id = s.hub_id
    where s.id = links.section_id and m.user_id = (select auth.uid())
  ));

-- Every content column, but never click_count: counts come only from /go.
grant insert (id, section_id, title, subtitle, url, image_url, description, tags, is_affiliate,
              disclosure_line, group_label, order_index, is_published, anchor, parent_id,
              cta_label, embed_provider, embed_id)
  on table public.links to authenticated;
grant update (section_id, title, subtitle, url, image_url, description, tags, is_affiliate,
              disclosure_line, group_label, order_index, is_published, anchor, parent_id,
              cta_label, embed_provider, embed_id)
  on table public.links to authenticated;
grant delete on table public.links to authenticated;

create policy "Members manage their hub's profile entries"
  on public.profile_entries for all to authenticated
  using (exists (
    select 1 from public.sections s
    join public.hub_members m on m.hub_id = s.hub_id
    where s.id = profile_entries.section_id and m.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.sections s
    join public.hub_members m on m.hub_id = s.hub_id
    where s.id = profile_entries.section_id and m.user_id = (select auth.uid())
  ));

grant insert, update, delete on table public.profile_entries to authenticated;

-- ---------------------------------------------------------------------------
-- claim_hub(): the only way to create a hub
-- ---------------------------------------------------------------------------

-- Creates an unpublished hub with the caller as owner and returns its id.
-- Errors (code P0001) carry a message fit to show the person as it is.
create function public.claim_hub(p_username text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user     uuid := auth.uid();
  v_username text := lower(btrim(coalesce(p_username, '')));
  v_name     text := btrim(coalesce(p_display_name, ''));
  v_hub      uuid;
begin
  if v_user is null then
    raise exception 'Sign in first.' using errcode = 'P0001';
  end if;

  if v_username !~ '^[a-z0-9](?:[a-z0-9_-]{0,28}[a-z0-9])?$' then
    raise exception 'Use 1 to 30 lowercase letters, numbers, - or _, starting and ending with a letter or number.'
      using errcode = 'P0001';
  end if;

  if char_length(v_name) not between 1 and 80 then
    raise exception 'Enter a name of 1 to 80 characters.' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.reserved_usernames r where r.username = v_username) then
    raise exception 'That name is reserved. Try another.' using errcode = 'P0001';
  end if;

  -- The free tier is one hub per account; the paid tier will raise this.
  if exists (select 1 from public.hub_members m where m.user_id = v_user and m.role = 'owner') then
    raise exception 'This account already has a page.' using errcode = 'P0001';
  end if;

  begin
    insert into public.hubs (username, display_name, is_published)
    values (v_username, v_name, false)
    returning id into v_hub;
  exception when unique_violation then
    raise exception 'That name is taken. Try another.' using errcode = 'P0001';
  end;

  insert into public.hub_members (hub_id, user_id, role) values (v_hub, v_user, 'owner');
  return v_hub;
end;
$$;

revoke all on function public.claim_hub(text, text) from public, anon;
grant execute on function public.claim_hub(text, text) to authenticated;
