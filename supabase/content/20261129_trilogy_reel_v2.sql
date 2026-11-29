-- Trilogy reel v2 (29 Nov 2026): Imran asked for the books to be the eye-catcher, then for real books at true scale.
-- The model (AI) stands behind a desk; the three real cover files are laid onto the books; the reel pushes in to the covers.
-- Caption, time and status unchanged. Safe to run twice.
update public.social_posts
set media_urls = array['https://media.imransyednaqvi.com/social/reel-ad-redacted-series-v2.mp4'],
    cover_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/social/gifts/ad-redacted-series-v2-cover.jpg',
    is_ai_generated = true
where id = 'fd74ffa0-e3a9-5ee9-aa12-d2d83c7ba8c5';

select to_char(scheduled_at at time zone 'UTC', 'DD Mon HH24:MI') as utc, status, split_part(media_urls[1], '/social/', 2) as file
from public.social_posts where id = 'fd74ffa0-e3a9-5ee9-aa12-d2d83c7ba8c5';
