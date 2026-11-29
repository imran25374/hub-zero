-- Character ads (29 Nov 2026): the ten scheduled reels for 1-10 Dec get the new "person holding the product" ads,
-- made with Imran's AI characters (Brown Bob, Blonde, Pink Braid in rotation). Captions, times and status are unchanged.
-- Reels on R2: media.imransyednaqvi.com/social/reel-ad-<anchor>.mp4 (10 s, 1080x1920, H.264).
-- Covers on Supabase Storage: hub-media/imran/social/gifts/ad-<anchor>-cover.jpg.
-- /picks: the nine gift picks show the model holding the product (hub-media/imran/picks/pick-<anchor>-model.jpg).
-- Every image is AI-generated and says so on the image; is_ai_generated applies Instagram's AI label.
-- Safe to run twice.

with v(id, anchor) as (values
  ('d6a207b8-eaca-5ff4-8647-891081865fa5'::uuid, 'nex-playground'),
  ('a3468fde-ad99-59b8-8a15-affc441f934f'::uuid, 'ninja-air-fryer-xl'),
  ('ba272883-9bda-5c30-aaf3-7e740024b636'::uuid, 'laneige-lip-mask'),
  ('b147e9ff-bb77-510c-8d1e-53f926ab4f97'::uuid, 'flip-7-vengeance'),
  ('5328b7da-8851-5f7e-af73-0e050ec5ae47'::uuid, 'bose-soundlink-micro-2'),
  ('df2998c2-1837-5ed4-939a-ac4e753a7107'::uuid, 'govee-floor-lamp'),
  ('f64d099f-bfed-5f9b-bd01-1bd2445e0817'::uuid, 'summer-fridays-balm'),
  ('edc4b12a-6772-5b9e-8613-0a5c065a1394'::uuid, 'anker-power-bank'),
  ('3a01daa0-74ba-5235-a038-21cdb84fbd3a'::uuid, 'unihand-hand-warmers'),
  ('fd74ffa0-e3a9-5ee9-aa12-d2d83c7ba8c5'::uuid, 'redacted-series'))
update public.social_posts p
set media_urls = array['https://media.imransyednaqvi.com/social/reel-ad-' || v.anchor || '.mp4'],
    cover_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/social/gifts/ad-' || v.anchor || '-cover.jpg',
    is_ai_generated = true
from v
where p.id = v.id;

with v(anchor) as (values
  ('nex-playground'), ('ninja-air-fryer-xl'), ('laneige-lip-mask'), ('flip-7-vengeance'), ('bose-soundlink-micro-2'),
  ('govee-floor-lamp'), ('summer-fridays-balm'), ('anker-power-bank'), ('unihand-hand-warmers'))
update public.links l
set image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || v.anchor || '-model.jpg'
from v
where l.image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || v.anchor || '.jpg';

-- Check: 10 reels and 9 picks should show the new files.
select 'reel' as what, to_char(scheduled_at at time zone 'UTC', 'DD Mon') as day, status, split_part(media_urls[1], '/social/', 2) as file
from public.social_posts
where media_urls[1] like '%/social/reel-ad-%'
union all
select 'pick', null, null, split_part(image_url, '/picks/', 2)
from public.links
where image_url like '%/picks/pick-%-model.jpg'
order by what, day, file;
