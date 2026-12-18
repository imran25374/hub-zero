-- 16 Dec 2026: new profile photo for Hub Zero (home hero, /profile and the Studio Tools pages).
-- Imran's studio portrait DSC09802 (arms crossed, gelled light), chosen by Claude from the two he sent;
-- cropped to head and shoulders for the round frame, 900 x 1000 WebP at hub-media/imran/profile-2026-12.webp.
-- The old photo (imran/profile.webp) stays in Storage, so going back is one line.
-- Safe to run twice.

begin;

update public.hubs
set profile_image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/profile-2026-12.webp'
where id = '0c24743e-90f5-4183-8484-46bc12f2e019';

do $$
declare n int;
begin
  select count(*) into n from public.hubs
  where id = '0c24743e-90f5-4183-8484-46bc12f2e019'
    and profile_image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/profile-2026-12.webp';
  if n <> 1 then
    raise exception 'Expected Hub Zero to have the new photo, found % rows', n;
  end if;
end $$;

commit;

select username, display_name, right(profile_image_url, 40) as photo from public.hubs
where id = '0c24743e-90f5-4183-8484-46bc12f2e019';
