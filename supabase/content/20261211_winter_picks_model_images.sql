-- 11 Dec 2026: the five Winter Wear cards on /picks show a model wearing the item
-- (the lifestyle pictures used in the winter pins, cropped square), as Imran asked.
-- Pictures are AI-generated like the old ones, so the ai-image tag and its note stay.
-- Kodak Smile+ and the Bedsure blanket keep their product shots. Safe to run twice.

begin;

update public.links l
set image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || l.anchor || '-model.jpg'
where l.section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28'
  and l.parent_id is null
  and l.anchor in ('orolay-down-jacket', 'ugg-classic-micro', 'carhartt-beanie', 'columbia-benton-springs', 'trendoux-gloves');

do $$
declare n int;
begin
  select count(*) into n from public.links
  where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and parent_id is null
    and anchor in ('orolay-down-jacket', 'ugg-classic-micro', 'carhartt-beanie', 'columbia-benton-springs', 'trendoux-gloves')
    and image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || anchor || '-model.jpg';
  if n <> 5 then
    raise exception 'Expected 5 Winter Wear cards with model pictures, found %', n;
  end if;
end $$;

commit;

select anchor, title, right(image_url, 45) as picture
from public.links
where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and parent_id is null
  and anchor in ('orolay-down-jacket', 'ugg-classic-micro', 'carhartt-beanie', 'columbia-benton-springs', 'trendoux-gloves')
order by anchor;
