-- 11 Dec 2026: other-store buttons for Before History and Before Religion on /books.
-- From the book marketing chat's handover of 11 Dec: Books 1 and 2 are now also sold through
-- Draft2Digital (Apple Books, Kobo, Barnes & Noble and more). Each gets a third button, after
-- Paperback and Kindle, to its Books2Read universal link, which lists every store, Amazon included.
-- Books2Read sends its Amazon clicks through its own redirect, so an affiliate tag may be added
-- there (from the Books2Read account settings). The button is marked (paid link) like the Kindle
-- buttons to be safe. Organic only: paid ads never point here.
--
-- Unchanged: Signs on the Horizon (KDP Select, Amazon only), Before Us (its universal link is not
-- live yet), the Gift the Trilogy panel (the 3-paperback cart only works on Amazon), page order,
-- and the Associates statement in the footer.
--
-- Also: Book 1's subtitle now ends "in Schools" (plural), as corrected on 11 Dec, and both books
-- say where else they are sold. No Kindle Unlimited wording was on the page (checked 11 Dec).
--
-- The new buttons' ids are fixed here so captions and pins can use them before the Run:
--   Before History   /go/8c07cbf0-5a95-5feb-a46a-e87df37ee862
--   Before Religion  /go/2adeea53-b6a9-5e83-8557-3f1f924e9a78
-- Safe to run twice.

begin;

do $$
declare n int;
begin
  insert into public.links
    (id, section_id, parent_id, title, url, tags, is_affiliate, disclosure_line, cta_label, order_index, is_published)
  select v.id::uuid, p.section_id, p.id, p.title, v.url,
         array['books2read', 'other-stores'], true, '(paid link)', 'Apple, Kobo, and more', 2, true
  from (values
    ('before-history',  '8c07cbf0-5a95-5feb-a46a-e87df37ee862',  'https://books2read.com/u/yPozLp'),
    ('before-religion', '2adeea53-b6a9-5e83-8557-3f1f924e9a78', 'https://books2read.com/u/Bexokp')
  ) as v(anchor, id, url)
  join public.links p
    on p.section_id = '21454f83-c288-4033-86dd-e8bcac679496' and p.parent_id is null and p.anchor = v.anchor
  where not exists (select 1 from public.links o where o.id = v.id::uuid);

  select count(*) into n from public.links
  where id in ('8c07cbf0-5a95-5feb-a46a-e87df37ee862', '2adeea53-b6a9-5e83-8557-3f1f924e9a78');
  if n <> 2 then
    raise exception 'Expected 2 other-store buttons, found %', n;
  end if;
end $$;

update public.links
set subtitle = 'The Advanced Ancient Civilizations They Don''t Teach in Schools'
where section_id = '21454f83-c288-4033-86dd-e8bcac679496' and parent_id is null and anchor = 'before-history';

update public.links
set description = description || ' Ebook and paperback on Amazon, Apple Books, Kobo, Barnes & Noble, and more.'
where section_id = '21454f83-c288-4033-86dd-e8bcac679496' and parent_id is null
  and anchor in ('before-history', 'before-religion')
  and description not like '%Apple Books%';

commit;

-- Check: every book and the gift panel, each with its buttons in order.
select p.order_index, p.anchor, o.order_index as button, coalesce(o.cta_label, p.cta_label) as label,
       coalesce(o.url, p.url) as goes_to, coalesce(o.id, p.id) as go_id
from public.links p
left join lateral (
  select null::int as order_index, null::text as cta_label, null::text as url, null::uuid as id
  union all
  select c.order_index, c.cta_label, c.url, c.id from public.links c where c.parent_id = p.id
) o on true
where p.section_id = '21454f83-c288-4033-86dd-e8bcac679496' and p.parent_id is null
  and p.anchor in ('gift', 'before-history', 'before-religion', 'before-us', 'signs-on-the-horizon')
order by p.order_index, o.order_index nulls first;
