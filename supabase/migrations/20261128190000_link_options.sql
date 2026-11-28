-- Hub Zero schema v9: more than one button per item, and custom button text.
--
-- A book sells as a paperback and on Kindle: one row on /books, two buttons.
-- A link with parent_id set is an "option" of that link: it is not a row of its
-- own, it is an extra button beside its parent's (Paperback | Kindle). Each
-- option is still a full link row, so it keeps its own /go/<id> click count,
-- its own affiliate flag and its own disclosure.
--
-- cta_label replaces the button text the site would otherwise work out from
-- the URL ("Buy on Amazon"), e.g. "Paperback", "Kindle", "Get all 3 on Kindle".
--
-- Grants and row-level security on links are unchanged: select is granted on
-- the whole table, and the existing policies cover option rows like any other.

alter table public.links
  add column parent_id uuid references public.links (id) on delete cascade,
  add column cta_label text check (char_length(cta_label) between 1 and 40);

alter table public.links
  add constraint links_parent_not_self check (parent_id is null or parent_id <> id);

create index links_parent_idx on public.links (parent_id) where parent_id is not null;

comment on column public.links.parent_id is
  'Set on an extra button for another link in the same section (e.g. Kindle beside Paperback). Such a link is shown as a button on its parent, not as an item.';
comment on column public.links.cta_label is
  'Button text, at most 40 characters. Null: the site words it from the URL (e.g. "Buy on Amazon").';
