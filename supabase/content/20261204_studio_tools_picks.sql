-- Studio Tools on /picks (4 Dec 2026).
-- Part 1 is migration 20261204120000_section_brand.sql (two new columns on sections).
-- Part 2 gives the picks section its brand: /picks and /picks/<category> then show
-- the Studio Tools band with the gift-box logo, no site menu, no portrait, and no
-- personal contact line in the footer. The Associates statement stays.
-- Safe to run more than once.

-- Part 1: schema
alter table public.sections
  add column if not exists brand_name text
    check (brand_name is null or char_length(brand_name) between 1 and 60),
  add column if not exists brand_logo_url text
    check (brand_logo_url is null or brand_logo_url ~ '^https://');

comment on column public.sections.brand_name is 'Set to give the section its own brand (e.g. Studio Tools on /picks): its pages show this name and brand_logo_url, with no site menu.';
comment on column public.sections.brand_logo_url is 'Square logo for brand_name, shown round in the page band; https only, ideally in hub-media.';

-- Part 2: content
do $$
declare n int;
begin
  update public.sections
     set brand_name = 'Studio Tools',
         brand_logo_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/studio-tools-logo.webp'
   where slug = 'picks'
     and hub_id = (select id from public.hubs where username = 'imran');
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Expected to update 1 picks section, updated %', n;
  end if;
end $$;

select slug, title, brand_name, brand_logo_url, show_in_nav::text
  from public.sections
 where slug = 'picks';
