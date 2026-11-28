-- 28 Nov 2026: two buttons on every book, one per format (Imran: "there should be two buttons ...
-- one for each format"). Needs migration 20261128190000_link_options.sql (parent_id, cta_label).
--
-- /books, each book row: "Paperback" (solid) and "Kindle" (outlined), each through its own /go link.
--   The existing row becomes the paperback; the Kindle button is a new option row under it.
--   Until today each book's single button went to the Kindle edition, so a book row's click count
--   from before 28 Nov counts Kindle clicks.
-- /books gift panel: "Add all 3 paperbacks to Amazon cart" (solid, unchanged link) and
--   "Get all 3 on Kindle" (outlined): the series page, where Amazon sells the three Kindle books
--   with one 1-Click button. Kindle books cannot go in a cart.
--
-- ASINs checked on Amazon.com on 28 Nov 2026:
--   Before History        paperback B0GZ6CZ6QR   Kindle B0GWXPY5PL
--   Before Religion       paperback B0H12732HM   Kindle B0GX32LQ4G
--   Before Us             paperback B0HJTSV727   Kindle B0HJ19P3H7
--   Signs on the Horizon  paperback B0HS85K6W6   Kindle B0HS7C9Q62
--   The Redacted Series, Kindle series page: B0GX78L5QX ("Buy 3 items now with 1-Click")
-- No prices anywhere. Safe to run twice.

begin;

create temp table book_formats (anchor text primary key, paperback text not null, kindle text not null) on commit drop;
insert into book_formats values
  ('before-history',       'B0GZ6CZ6QR', 'B0GWXPY5PL'),
  ('before-religion',      'B0H12732HM', 'B0GX32LQ4G'),
  ('before-us',            'B0HJTSV727', 'B0HJ19P3H7'),
  ('signs-on-the-horizon', 'B0HS85K6W6', 'B0HS7C9Q62');

-- Each book row becomes the paperback.
update public.links l
set url = 'https://www.amazon.com/dp/' || f.paperback || '?tag=world25374-20',
    cta_label = 'Paperback',
    is_affiliate = true,
    disclosure_line = '(paid link)'
from book_formats f
where l.section_id = '21454f83-c288-4033-86dd-e8bcac679496'
  and l.parent_id is null
  and l.anchor = f.anchor;

-- A Kindle button under each book.
insert into public.links
  (section_id, parent_id, title, url, tags, is_affiliate, disclosure_line, cta_label, order_index, is_published)
select l.section_id, l.id, l.title,
       'https://www.amazon.com/dp/' || f.kindle || '?tag=world25374-20',
       array['amazon', 'kindle'], true, '(paid link)', 'Kindle', 1, true
from public.links l
join book_formats f on f.anchor = l.anchor
where l.section_id = '21454f83-c288-4033-86dd-e8bcac679496'
  and l.parent_id is null
  and not exists (select 1 from public.links o where o.parent_id = l.id and o.cta_label = 'Kindle');

-- The gift panel: name the paperback button, and say what each format does.
update public.links
set cta_label = 'Add all 3 paperbacks to Amazon cart',
    subtitle = 'All three Redacted Series books, as paperbacks or on Kindle',
    description = 'For the reader who always asks how they knew. Before History, Before Religion and Before Us each stand on their own; together they follow one question from the first carved pillars to the minds that left no trace. Paperbacks: Amazon lists the three books and asks you to confirm before anything goes in your cart. Kindle: the series page sells all three with one 1-Click button; to send a Kindle book as a gift, choose Buy for others on its page.'
where section_id = '21454f83-c288-4033-86dd-e8bcac679496' and anchor = 'gift' and parent_id is null;

-- "Get all 3 on Kindle" beside it.
insert into public.links
  (section_id, parent_id, title, url, tags, is_affiliate, disclosure_line, cta_label, order_index, is_published)
select g.section_id, g.id, g.title,
       'https://www.amazon.com/dp/B0GX78L5QX?tag=world25374-20',
       array['amazon', 'kindle'], true, '(paid link)', 'Get all 3 on Kindle', 1, true
from public.links g
where g.section_id = '21454f83-c288-4033-86dd-e8bcac679496'
  and g.anchor = 'gift' and g.parent_id is null
  and not exists (select 1 from public.links o where o.parent_id = g.id);

commit;

-- Check: every book and the gift panel, each with its buttons in order.
select p.anchor, p.cta_label as first_button,
       coalesce(substring(p.url from '/dp/([A-Z0-9]{10})'), 'cart of 3 paperbacks') as first_goes_to,
       o.cta_label as second_button, substring(o.url from '/dp/([A-Z0-9]{10})') as second_goes_to
from public.links p
left join public.links o on o.parent_id = p.id
where p.section_id = '21454f83-c288-4033-86dd-e8bcac679496' and p.parent_id is null
  and p.anchor in ('gift', 'before-history', 'before-religion', 'before-us', 'signs-on-the-horizon')
order by p.order_index;
