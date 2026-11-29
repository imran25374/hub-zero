-- medicube character ad (29 Nov 2026): Imran asked for the Sunday Black Friday reel to be redone with the characters.
-- Blonde, powder-blue turtleneck, bathroom vanity; text BLACK FRIDAY / PORE CARE IN ONE SWIPE / 70 PADS PER JAR*.
-- Caption, time and status unchanged. Each update must hit exactly one row, or nothing changes.
do $$
declare n int;
begin
  update public.social_posts
  set media_urls = array['https://media.imransyednaqvi.com/social/reel-ad-medicube-pads.mp4'],
      cover_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/social/gifts/ad-medicube-pads-cover.jpg',
      is_ai_generated = true
  where caption ilike '#ad medicube%'
    and (scheduled_at at time zone 'America/New_York')::date = date '2026-11-29';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'expected 1 medicube post on 29 Nov, found %', n; end if;

  update public.links
  set image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-medicube-pads-model.jpg'
  where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and anchor = 'medicube-pads';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'expected 1 medicube pick, found %', n; end if;
end $$;

select 'post' as what, to_char(scheduled_at at time zone 'America/New_York', 'Dy DD Mon HH24:MI') || ' ET' as when_, status::text as status,
       split_part(media_urls[1], '/social/', 2) as file
from public.social_posts
where caption ilike '#ad medicube%' and (scheduled_at at time zone 'America/New_York')::date = date '2026-11-29'
union all
select 'pick', anchor, '', split_part(image_url, '/picks/', 2)
from public.links where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and anchor = 'medicube-pads';
