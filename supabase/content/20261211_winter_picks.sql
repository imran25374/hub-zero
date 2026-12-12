-- 11 Dec 2026: winter picks for /picks (Studio Tools).
--
-- Adds seven picks chosen from what is selling on Amazon US this month: five in a new
-- "Winter Wear" group (it becomes /picks/winter-wear and sorts first, order 1-5), the
-- KODAK Smile+ in Tech and the Bedsure heated blanket in Home. Each has an AI-generated
-- picture already uploaded to hub-media/imran/picks/pick-<anchor>.jpg and the ai-image tag.
--
-- Links carry the Associates tag world25374-20; the page sends clicks through /go.
-- Three go to the product page (/dp/ASIN). Four (UGG, TRENDOUX, KODAK, Bedsure) go to a
-- tagged Amazon search for the product until SiteStripe product links replace them.
--
-- Anchors are stable once shared: ads use /picks?item=<anchor>, pins /picks#<anchor>.
-- Safe to run twice: inserts skip an anchor that already exists.

begin;

insert into public.links
  (section_id, title, url, image_url, description, tags, is_affiliate, disclosure_line,
   group_label, order_index, is_published, anchor)
select '2775e69f-7f7e-4ed4-93eb-16bf609c5c28', v.title, v.url,
       'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || v.anchor || '.jpg',
       v.description, array['winter-2026', 'amazon', 'ai-image'], true, '(paid link)',
       v.group_label, v.order_index, true, v.anchor
from (values
  ('kodak-smile-plus', 'Tech', 15,
   'KODAK Smile+ 2-in-1 Instant Print Camera',
   'https://www.amazon.com/s?k=KODAK+Smile%2B+2-in-1+Digital+Instant+Print+Camera&tag=world25374-20',
   'A 2-in-1 instant camera and Bluetooth photo printer: shoot and print 2x3-inch sticky-back photos on ink-free Zink paper, or print from your phone. A gift that gets passed around the room.'),
  ('orolay-down-jacket', 'Winter Wear', 1,
   'Orolay Women''s Thickened Down Jacket',
   'https://www.amazon.com/dp/B00HHOXSGK?tag=world25374-20',
   'The down coat known as "the Amazon coat": a fleece-lined hood, six pockets and side zips at the hem. Many colours and sizes on the listing.'),
  ('bedsure-heated-blanket', 'Home', 105,
   'Bedsure Dual-Control Heated Blanket',
   'https://www.amazon.com/s?k=Bedsure+Heated+Blanket+Queen+Dual+Control&tag=world25374-20',
   'Bedsure''s dual-control heated blankets: each side of the bed sets its own warmth, with several heat levels and a timer. Pick the size and colour on the listing.'),
  ('ugg-classic-micro', 'Winter Wear', 2,
   'UGG Women''s Classic Micro Boot',
   'https://www.amazon.com/s?k=UGG+Women%27s+Classic+Micro+Boot&tag=world25374-20',
   'UGG''s Classic Micro: the low-profile take on the Classic Boot, with a suede upper, sheepskin lining and a rear pull tab. Choose size and colour on the listing.'),
  ('carhartt-beanie', 'Winter Wear', 3,
   'Carhartt Knit Cuffed Beanie',
   'https://www.amazon.com/dp/B0DNG8X91P?tag=world25374-20',
   'The knit cuffed beanie Carhartt has made since 1987: stretchy acrylic rib knit, a fold-up cuff and the patch on the front. One size, lots of colours.'),
  ('columbia-benton-springs', 'Winter Wear', 4,
   'Columbia Women''s Benton Springs Full-Zip Fleece',
   'https://www.amazon.com/dp/B003NX8CPQ?tag=world25374-20',
   'Columbia''s classic full-zip fleece: soft MTR polyester fleece, a stand collar, zippered hand pockets and a drawcord at the hem. A layer for every cold day.'),
  ('trendoux-gloves', 'Winter Wear', 5,
   'TRENDOUX Touchscreen Winter Gloves',
   'https://www.amazon.com/s?k=TRENDOUX+Winter+Gloves+Touch+Screen&tag=world25374-20',
   'Thermal knit gloves with touchscreen fingertips and a silicone anti-slip palm, for men and women. Text without taking them off. Several sizes and colours.')
) as v(anchor, group_label, order_index, title, url, description)
where not exists (
  select 1 from public.links l
  where l.section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and l.anchor = v.anchor
);

commit;

select group_label, order_index, anchor, title
from public.links
where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28'
order by order_index;
