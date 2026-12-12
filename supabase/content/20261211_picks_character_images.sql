-- 11 Dec 2026: /picks cards now show Imran's own three AI characters (Pink Braid,
-- Brown Bob and Blonde, first made on hix.ai) with each product, in modest winter
-- outfits and at true scale. Pictures made in Higgsfield (GPT Image 2.6) on 11 Dec,
-- uploaded to hub-media/imran/picks/pick-<anchor>-char.jpg.
--
-- Covers 13 cards:
--   Winter Wear: orolay-down-jacket, ugg-classic-micro, carhartt-beanie,
--                columbia-benton-springs, trendoux-gloves
--   Tech:        kodak-smile-plus, echo-dot, fire-tv-stick-4k, airpods-pro-3,
--                airtag-2, apple-watch-s12, beats-solo-4, kindle-paperwhite
--
-- The older -model.jpg and product pictures stay in storage, so this is easy to undo.
-- Every picture is AI-generated, so each card keeps (or gets) the ai-image tag and its
-- 'AI-generated image' note. Safe to run twice.

begin;

update public.links l
set image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || l.anchor || '-char.jpg',
    tags = case when 'ai-image' = any(l.tags) then l.tags else array_append(l.tags, 'ai-image') end
where l.section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28'
  and l.parent_id is null
  and l.anchor in ('orolay-down-jacket', 'ugg-classic-micro', 'carhartt-beanie',
                   'columbia-benton-springs', 'trendoux-gloves', 'kodak-smile-plus',
                   'echo-dot', 'fire-tv-stick-4k', 'airpods-pro-3', 'airtag-2',
                   'apple-watch-s12', 'beats-solo-4', 'kindle-paperwhite');

do $$
declare n int;
begin
  select count(*) into n from public.links
  where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and parent_id is null
    and anchor in ('orolay-down-jacket', 'ugg-classic-micro', 'carhartt-beanie',
                   'columbia-benton-springs', 'trendoux-gloves', 'kodak-smile-plus',
                   'echo-dot', 'fire-tv-stick-4k', 'airpods-pro-3', 'airtag-2',
                   'apple-watch-s12', 'beats-solo-4', 'kindle-paperwhite')
    and image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || anchor || '-char.jpg'
    and 'ai-image' = any(tags);
  if n <> 13 then
    raise exception 'Expected 13 picks cards with character pictures, found %', n;
  end if;
end $$;

commit;

select group_label, anchor, right(image_url, 42) as picture
from public.links
where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and parent_id is null
  and image_url like '%-char.jpg'
order by group_label, order_index;
