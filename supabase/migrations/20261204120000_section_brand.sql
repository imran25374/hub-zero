-- Hub Zero schema v11: a section can stand on its own under a brand of its own.
-- When brand_name is set, the section's pages (/picks and /picks/<category>)
-- open with that brand's name and logo instead of the hub's, with no menu back
-- to the rest of the site and no personal contact line in the footer. The
-- Associates statement stays on every page (it is fixed in code).
-- Grants and row-level security on sections are unchanged (table-level select).

alter table public.sections
  add column if not exists brand_name text
    check (brand_name is null or char_length(brand_name) between 1 and 60),
  add column if not exists brand_logo_url text
    check (brand_logo_url is null or brand_logo_url ~ '^https://');

comment on column public.sections.brand_name is 'Set to give the section its own brand (e.g. Studio Tools on /picks): its pages show this name and brand_logo_url, with no site menu.';
comment on column public.sections.brand_logo_url is 'Square logo for brand_name, shown round in the page band; https only, ideally in hub-media.';
