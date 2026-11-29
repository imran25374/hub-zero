-- Cyber-weekend character ads (29 Nov 2026): Imran asked for the Sunday medicube and Monday BIODANCE reels
-- to be redone with the characters. Captions, times and status unchanged. Replaces 20261129_medicube_character_ad.sql
-- (safe if that already ran). Each update must hit exactly one row, or nothing changes.
do $$
declare n int;
begin
  -- Sun 29 Nov, 2 PM ET: medicube Zero Pore Pad 2.0 (Blonde, powder-blue turtleneck; 70 PADS PER JAR*)
  update public.social_posts
  set media_urls = array['https://media.imransyednaqvi.com/social/reel-ad-medicube-pads.mp4'],
      cover_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/social/gifts/ad-medicube-pads-cover.jpg',
      is_ai_generated = true
  where caption ilike '#ad medicube%'
    and (scheduled_at at time zone 'America/New_York')::date = date '2026-11-29';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'expected 1 medicube post on 29 Nov, found %', n; end if;

  -- Mon 30 Nov, 2 PM ET: BIODANCE Bio-Collagen Real Deep Mask (Pink Braid, cream cable-knit; +20% RADIANCE AFTER ONE USE*)
  update public.social_posts
  set media_urls = array['https://media.imransyednaqvi.com/social/reel-ad-biodance-mask.mp4'],
      cover_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/social/gifts/ad-biodance-mask-cover.jpg',
      is_ai_generated = true
  where caption ilike '#ad BIODANCE%'
    and (scheduled_at at time zone 'America/New_York')::date = date '2026-11-30';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'expected 1 BIODANCE post on 30 Nov, found %', n; end if;

  -- /picks photos
  update public.links
  set image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || anchor || '-model.jpg'
  where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and anchor in ('medicube-pads', 'biodance-mask');
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'expected 2 picks, found %', n; end if;
end $$;

select 'post' as what, to_char(scheduled_at at time zone 'America/New_York', 'Dy DD Mon HH24:MI') || ' ET' as when_,
       status::text as status, split_part(media_urls[1], '/social/', 2) as file
from public.social_posts
where (caption ilike '#ad medicube%' and (scheduled_at at time zone 'America/New_York')::date = date '2026-11-29')
   or (caption ilike '#ad BIODANCE%' and (scheduled_at at time zone 'America/New_York')::date = date '2026-11-30')
union all
select 'pick', anchor, '', split_part(image_url, '/picks/', 2)
from public.links where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and anchor in ('medicube-pads', 'biodance-mask');
