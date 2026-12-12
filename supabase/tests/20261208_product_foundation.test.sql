-- Access tests for schema v12 (product foundation). Run after the stub and all
-- migrations on a throwaway local database; every line prints "ok" or stops.

\set ON_ERROR_STOP 1
set client_min_messages = notice;

-- ---------------------------------------------------------------------------
-- Fixtures (as the database owner): three accounts and a published Hub Zero.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@example.test'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@example.test'),
  ('99999999-0000-0000-0000-000000000009', 'owner@example.test');

insert into public.hubs (id, username, display_name, is_published)
values ('10000000-0000-0000-0000-000000000000', 'imran', 'Imran Naqvi', true);
insert into public.sections (id, hub_id, slug, title, layout_id)
values ('20000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000000', 'books', 'Books', 'magazine-grid');
insert into public.links (id, section_id, title, url)
values ('30000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000000', 'Before History', 'https://example.com/book');
insert into public.hub_members (hub_id, user_id, role)
values ('10000000-0000-0000-0000-000000000000', '99999999-0000-0000-0000-000000000009', 'owner');

-- ---------------------------------------------------------------------------
-- Visitors
-- ---------------------------------------------------------------------------
set role anon;
select test.expect_rows($$select 1 from public.hubs$$, 1, 'anon sees the published hub');
select test.expect_error($$select public.claim_hub('anon', 'Anon')$$, 'permission denied%', 'anon cannot claim a hub');
select test.expect_error($$insert into public.links (section_id, title, url) values ('20000000-0000-0000-0000-000000000000', 'x', 'https://x.test')$$,
  'permission denied%', 'anon cannot add links');
select test.expect_error($$select 1 from public.reserved_usernames$$, 'permission denied%', 'anon cannot read the reserved list');
reset role;

-- ---------------------------------------------------------------------------
-- Account A claims a hub and builds it
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);

select test.expect_error($$select public.claim_hub('Bad Name!', 'X')$$, 'Use 1 to 30 lowercase%', 'malformed name refused');
select test.expect_error($$select public.claim_hub('-demo', 'X')$$, 'Use 1 to 30 lowercase%', 'leading hyphen refused');
select test.expect_error($$select public.claim_hub('admin', 'X')$$, 'That name is reserved%', 'reserved route name refused');
select test.expect_error($$select public.claim_hub('linkhub', 'X')$$, 'That name is reserved%', 'reserved generic name refused');
select test.expect_error($$select public.claim_hub('imran', 'X')$$, 'That name is taken%', 'taken name refused');
select test.expect_error($$select public.claim_hub('demo-1', '   ')$$, 'Enter a name%', 'empty display name refused');

select test.expect_rows($$select public.claim_hub('  Demo-1 ', 'Demo Person')$$, 1, 'A claims demo-1 (trimmed, lowercased)');
select test.expect_error($$select public.claim_hub('demo-2', 'Second')$$, 'This account already has a page%', 'one hub per free account');

select test.expect_rows($$select 1 from public.hubs where username = 'demo-1' and not is_published$$, 1, 'A reads own unpublished hub');
select test.expect_rows($$select 1 from public.hub_members$$, 1, 'A sees only own membership');
select test.expect_changed($$update public.hubs set display_name = 'Demo', identity_statement = 'Testing' where username = 'demo-1'$$, 1, 'A edits own hub');
select test.expect_changed($$update public.hubs set social_links = '[{"label":"Instagram","url":"https://www.instagram.com/demo","platform":"instagram","handle":"demo"}]' where username = 'demo-1'$$,
  1, 'A saves socials with platform and handle');
select test.expect_error($$update public.hubs set social_links = '[{"label":"Site","url":"http://demo.test"}]' where username = 'demo-1'$$,
  '%hubs_social_links_shape%', 'non-https social refused');
select test.expect_error($$update public.hubs set username = 'renamed' where username = 'demo-1'$$, 'permission denied%', 'A cannot rename the hub directly');
select test.expect_changed($$update public.hubs set display_name = 'Hijacked' where username = 'imran'$$, 0, 'A cannot edit Hub Zero');
select test.expect_error($$insert into public.hubs (username, display_name) values ('sneaky', 'Sneaky')$$, 'permission denied%', 'A cannot create a hub except through claim_hub');
select test.expect_error($$insert into public.hub_members (hub_id, user_id, role) values ('10000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'editor')$$,
  'permission denied%', 'A cannot add itself to another hub');

-- Sections
select test.expect_changed($$insert into public.sections (id, hub_id, slug, title, layout_id, home_display)
  select '40000000-0000-0000-0000-000000000000', id, 'featured', 'Featured', 'classic-stack', 'inline' from public.hubs where username = 'demo-1'$$,
  1, 'A adds a section to own hub');
select test.expect_error($$insert into public.sections (hub_id, slug, title, layout_id) values ('10000000-0000-0000-0000-000000000000', 'mine', 'Mine', 'classic-stack')$$,
  'new row violates row-level security%', 'A cannot add a section to Hub Zero');
select test.expect_error($$insert into public.sections (hub_id, slug, title, layout_id) select id, 'odd', 'Odd', 'free-canvas' from public.hubs where username = 'demo-1'$$,
  '%layout_archetype%', 'only the five layouts');
select test.expect_error($$update public.sections set hub_id = '10000000-0000-0000-0000-000000000000' where id = '40000000-0000-0000-0000-000000000000'$$,
  'new row violates row-level security%', 'A cannot move a section into Hub Zero');

-- Links and embeds
select test.expect_changed($$insert into public.links (id, section_id, title, url, embed_provider, embed_id)
  values ('50000000-0000-0000-0000-000000000000', '40000000-0000-0000-0000-000000000000', 'Instagram reel', 'https://www.instagram.com/reel/DgOINtwBr5H/', 'instagram', 'DgOINtwBr5H')$$,
  1, 'A adds an Instagram embed');
select test.expect_changed($$insert into public.links (section_id, title, url, embed_provider, embed_id)
  values ('40000000-0000-0000-0000-000000000000', 'Track', 'https://open.spotify.com/track/abc', 'spotify', 'track:4uLU6hMCjMI75M1A2tKUQC')$$,
  1, 'Spotify type:id accepted');
select test.expect_error($$insert into public.links (section_id, title, url, embed_provider)
  values ('40000000-0000-0000-0000-000000000000', 'Half', 'https://youtu.be/x', 'youtube')$$, '%links_embed_pair%', 'provider without id refused');
select test.expect_error($$insert into public.links (section_id, title, url, embed_provider, embed_id)
  values ('40000000-0000-0000-0000-000000000000', 'Odd', 'https://example.test', 'myspace', 'abc')$$, '%embed_provider_check%', 'unknown provider refused');
select test.expect_error($$insert into public.links (section_id, title, url, embed_provider, embed_id)
  values ('40000000-0000-0000-0000-000000000000', 'Odd', 'https://youtu.be/x', 'youtube', '<script>')$$, '%embed_id_check%', 'unsafe embed id refused');
select test.expect_error($$insert into public.links (section_id, title, url) values ('40000000-0000-0000-0000-000000000000', 'Bad', 'javascript:alert(1)')$$,
  '%links_url_check%', 'javascript: link refused');
select test.expect_error($$insert into public.links (section_id, title, url, is_affiliate) values ('40000000-0000-0000-0000-000000000000', 'Deal', 'https://example.test/deal', true)$$,
  '%links_affiliate_disclosure%', 'affiliate link without disclosure refused');
select test.expect_error($$insert into public.links (section_id, title, url, click_count) values ('40000000-0000-0000-0000-000000000000', 'Fake', 'https://example.test', 1000)$$,
  'permission denied%', 'A cannot set click counts on insert');
select test.expect_error($$update public.links set click_count = 1000 where id = '50000000-0000-0000-0000-000000000000'$$,
  'permission denied%', 'A cannot change click counts');
select test.expect_changed($$update public.links set title = 'My reel' where id = '50000000-0000-0000-0000-000000000000'$$, 1, 'A edits own link');
select test.expect_error($$insert into public.links (section_id, title, url) values ('20000000-0000-0000-0000-000000000000', 'Spam', 'https://spam.test')$$,
  'new row violates row-level security%', 'A cannot add links to Hub Zero');
select test.expect_changed($$delete from public.links where id = '30000000-0000-0000-0000-000000000000'$$, 0, 'A cannot delete Hub Zero links');
select test.expect_error($$update public.links set section_id = '20000000-0000-0000-0000-000000000000' where id = '50000000-0000-0000-0000-000000000000'$$,
  'new row violates row-level security%', 'A cannot move a link into Hub Zero');

-- Profile entries follow the same rule
select test.expect_changed($$insert into public.profile_entries (section_id, kind, title) values ('40000000-0000-0000-0000-000000000000', 'achievement', 'Did a thing')$$,
  1, 'A adds a profile entry');
select test.expect_error($$insert into public.profile_entries (section_id, kind, title) values ('20000000-0000-0000-0000-000000000000', 'achievement', 'Not mine')$$,
  'new row violates row-level security%', 'A cannot add profile entries to Hub Zero');

-- Server-only functions stay closed
select test.expect_error($$select public.record_click('30000000-0000-0000-0000-000000000000', 'abcdefabcdefabcdef')$$, 'permission denied%', 'A cannot record clicks directly');
select test.expect_error($$select 1 from public.reserved_usernames$$, 'permission denied%', 'A cannot read the reserved list');
reset role;

-- ---------------------------------------------------------------------------
-- Account B: cannot see or touch A's unpublished hub
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', false);
select test.expect_rows($$select 1 from public.hubs where username = 'demo-1'$$, 0, 'B cannot see A''s unpublished hub');
select test.expect_rows($$select 1 from public.sections where id = '40000000-0000-0000-0000-000000000000'$$, 0, 'B cannot see A''s sections');
select test.expect_rows($$select 1 from public.links where section_id = '40000000-0000-0000-0000-000000000000'$$, 0, 'B cannot see A''s links');
select test.expect_changed($$update public.hubs set display_name = 'Hijacked' where username = 'demo-1'$$, 0, 'B cannot edit A''s hub');
select test.expect_changed($$delete from public.sections where id = '40000000-0000-0000-0000-000000000000'$$, 0, 'B cannot delete A''s section');
select test.expect_error($$insert into public.links (section_id, title, url) values ('40000000-0000-0000-0000-000000000000', 'Spam', 'https://spam.test')$$,
  'new row violates row-level security%', 'B cannot add links to A''s section');
select test.expect_error($$select public.claim_hub('demo-1', 'Copycat')$$, 'That name is taken%', 'B cannot take A''s name');
select test.expect_rows($$select public.claim_hub('b-page', 'B Person')$$, 1, 'B claims its own hub');
reset role;

-- ---------------------------------------------------------------------------
-- Publishing: visitors see A's hub only once A publishes it
-- ---------------------------------------------------------------------------
set role anon;
select test.expect_rows($$select 1 from public.hubs where username = 'demo-1'$$, 0, 'anon cannot see the unpublished hub');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
select test.expect_changed($$update public.hubs set is_published = true where username = 'demo-1'$$, 1, 'A publishes own hub');
select test.expect_changed($$update public.links set is_published = false where section_id = '40000000-0000-0000-0000-000000000000' and embed_provider = 'spotify'$$,
  1, 'A hides one link');
reset role;

set role anon;
select test.expect_rows($$select 1 from public.hubs where username = 'demo-1'$$, 1, 'anon sees the published hub');
select test.expect_rows($$select 1 from public.links where section_id = '40000000-0000-0000-0000-000000000000'$$, 1, 'anon sees only published links');
select test.expect_rows($$select 1 from public.links where embed_provider = 'instagram' and embed_id = 'DgOINtwBr5H'$$, 1, 'anon reads embed columns');
reset role;

-- ---------------------------------------------------------------------------
-- Hub Zero's owner can now edit Hub Zero through the API, but not claim more
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000009', false);
select test.expect_changed($$update public.hubs set identity_statement = 'Edited by the owner' where username = 'imran'$$, 1, 'owner edits Hub Zero');
select test.expect_error($$select public.claim_hub('second', 'Second')$$, 'This account already has a page%', 'owner cannot claim a second hub');
select test.expect_rows($$select 1 from public.hubs where username = 'demo-1'$$, 1, 'owner sees A''s hub only because it is published');
reset role;

-- The secret key still does everything
set role service_role;
select test.expect_rows($$select 1 from public.reserved_usernames where username = 'admin'$$, 1, 'service role reads the reserved list');
reset role;

\echo 'ALL PRODUCT FOUNDATION TESTS PASSED'
