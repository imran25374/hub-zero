-- Before Us: other-store button. RUN ONLY ONCE https://books2read.com/u/vYrp92 SHOWS THE BOOK.
-- On 11 Dec 2026 that link still showed Books2Read's 'UBL is currently unavailable' page, Draft2Digital
-- listed every store as Publishing, and Kobo did not list the book yet.
-- Same pattern as 20261211_books_other_stores.sql (Before History and Before Religion).
-- Button: Before Us  /go/7e7f8834-c28a-5fbe-85ac-26f3dfcde212
-- Safe to run twice.

begin;

insert into public.links
  (id, section_id, parent_id, title, url, tags, is_affiliate, disclosure_line, cta_label, order_index, is_published)
select '7e7f8834-c28a-5fbe-85ac-26f3dfcde212'::uuid, p.section_id, p.id, p.title, 'https://books2read.com/u/vYrp92',
       array['books2read', 'other-stores'], true, '(paid link)', 'Apple, Kobo, and more', 2, true
from public.links p
where p.section_id = '21454f83-c288-4033-86dd-e8bcac679496' and p.parent_id is null and p.anchor = 'before-us'
  and not exists (select 1 from public.links o where o.id = '7e7f8834-c28a-5fbe-85ac-26f3dfcde212'::uuid);

update public.links
set description = description || ' Ebook and paperback on Amazon, Apple Books, Kobo, Barnes & Noble, and more.'
where section_id = '21454f83-c288-4033-86dd-e8bcac679496' and parent_id is null and anchor = 'before-us'
  and description not like '%Apple Books%';

commit;

select coalesce(c.cta_label, p.cta_label) as label, coalesce(c.url, p.url) as goes_to, coalesce(c.id, p.id) as go_id
from public.links p
left join public.links c on c.parent_id = p.id
where p.section_id = '21454f83-c288-4033-86dd-e8bcac679496' and p.parent_id is null and p.anchor = 'before-us'
order by c.order_index nulls first;
