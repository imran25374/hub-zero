-- 15 Dec 2026: two Instagram carousels for @studiotools.marketing that gather the winter ads, as DRAFTS
-- for Imran to approve in the planner. Imran wants to boost these two instead of each reel.
--   Post 1, Winter Wear (Wed 16 Dec, 14:00 US Eastern / 19:00 UTC): UGG porch, Orolay, Carhartt, TRENDOUX
--     videos and the Columbia character picture.
--   Post 2, Home and Gifts (Thu 17 Dec, 14:00 US Eastern / 19:00 UTC): Bedsure video, KODAK and Echo Dot
--     character pictures.
-- Every slide is 4:5 (1080x1350) with #ad, LINK IN BIO, the Associates line and an AI note; is_ai_generated
-- puts Instagram's AI label on the carousel. Videos on R2, pictures on Supabase Storage.
-- Captions: #ad first, no prices, no Amazon links, 3 hashtags.
-- Boost warning: under the Associates agreement (Commission Income Statement 2(c)), purchases referred
-- through ads Imran pays for may earn no commission, even via Hub Zero.
-- Safe to run twice.

begin;

insert into public.social_posts
  (id, hub_id, channel, kind, scheduled_at, caption, media_urls, cover_url, share_to_feed, is_affiliate, is_ai_generated, promotes, status)
values
  ('2c026212-3c3b-5006-aa2f-9a1f22ddccbb', '0c24743e-90f5-4183-8484-46bc12f2e019', 'instagram', 'carousel', '2026-12-16T19:00:00Z',
   $c$#ad Winter picks that are selling fast right now. Swipe through:

1. UGG Classic Micro: suede upper, sheepskin lining and a rear pull tab.
2. Orolay Thickened Down Jacket, the coat people call "the Amazon coat": a fleece-lined hood and six pockets.
3. Carhartt Knit Cuffed Beanie: stretchy rib knit with a fold-up cuff.
4. TRENDOUX winter gloves: touchscreen fingertips, so you can text without taking them off.
5. Columbia Benton Springs full-zip fleece: soft, light and made for layering.

Check today's prices at the link in bio.

As an Amazon Associate I earn from qualifying purchases.

#WinterFashion #StockingStuffers #AmazonFinds$c$,
   array['https://media.imransyednaqvi.com/social/carousel-winter-wear-1-ugg-classic-micro.mp4', 'https://media.imransyednaqvi.com/social/carousel-winter-wear-2-orolay-down-jacket.mp4', 'https://media.imransyednaqvi.com/social/carousel-winter-wear-3-carhartt-beanie.mp4', 'https://media.imransyednaqvi.com/social/carousel-winter-wear-4-trendoux-gloves.mp4', 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/social/winter/carousel-winter-wear-5-columbia-benton-springs.jpg'],
   null, true, true, true, $c$Winter Wear carousel: UGG, Orolay, Carhartt, TRENDOUX, Columbia. Deep link: https://imransyednaqvi.com/picks/winter-wear. Boosted sales may earn no commission (2(c)).$c$, 'draft'),
  ('85ff505d-73c6-5b5d-9ac1-43311ba424ca', '0c24743e-90f5-4183-8484-46bc12f2e019', 'instagram', 'carousel', '2026-12-17T19:00:00Z',
   $c$#ad Cosy-home and gift picks for the season. Swipe through:

1. Bedsure dual-control heated blanket: each side of the bed sets its own warmth, with a timer.
2. KODAK Smile+: an instant camera and Bluetooth photo printer in one, with no ink to buy.
3. Amazon Echo Dot (newest model): brilliant sound and a smart home hub, designed for Alexa+.

Check today's prices at the link in bio.

As an Amazon Associate I earn from qualifying purchases.

#GiftIdeas #CozyHome #ChristmasGifts$c$,
   array['https://media.imransyednaqvi.com/social/carousel-home-gifts-1-bedsure-heated-blanket.mp4', 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/social/winter/carousel-home-gifts-2-kodak-smile-plus.jpg', 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/social/winter/carousel-home-gifts-3-echo-dot.jpg'],
   null, true, true, true, $c$Home and gifts carousel: Bedsure blanket, KODAK Smile+, Echo Dot. Deep link: https://imransyednaqvi.com/picks. Boosted sales may earn no commission (2(c)).$c$, 'draft')
on conflict (id) do nothing;

do $$
declare n int;
begin
  select count(*) into n from public.social_posts
  where id in ('2c026212-3c3b-5006-aa2f-9a1f22ddccbb', '85ff505d-73c6-5b5d-9ac1-43311ba424ca') and kind = 'carousel' and is_affiliate and is_ai_generated
    and array_length(media_urls, 1) in (5, 3);
  if n <> 2 then
    raise exception 'Expected the 2 winter carousels, found %', n;
  end if;
end $$;

commit;

select to_char(scheduled_at at time zone 'UTC', 'DD Mon HH24:MI') as utc, kind, status,
       array_length(media_urls, 1) as slides, left(caption, 60) as caption
from public.social_posts
where id in ('2c026212-3c3b-5006-aa2f-9a1f22ddccbb', '85ff505d-73c6-5b5d-9ac1-43311ba424ca')
order by scheduled_at;
