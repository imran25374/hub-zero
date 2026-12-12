-- 11 Dec 2026: Kodak Smile+ and Amazon Echo Dot cards on /picks show people using them,
-- like the Winter Wear cards. Kodak: the lifestyle picture from the winter pin, cropped
-- square. Echo Dot: a new AI picture (Higgsfield, 11 Dec) of a woman talking to it.
-- Both are AI-generated, so the ai-image tag and its note stay. Safe to run twice.

begin;

update public.links l
set image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || l.anchor || '-model.jpg'
where l.section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28'
  and l.parent_id is null
  and l.anchor in ('kodak-smile-plus', 'echo-dot');

do $$
declare n int;
begin
  select count(*) into n from public.links
  where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and parent_id is null
    and anchor in ('kodak-smile-plus', 'echo-dot')
    and image_url = 'https://jrjqtdjlchiyxoluixlv.supabase.co/storage/v1/object/public/hub-media/imran/picks/pick-' || anchor || '-model.jpg';
  if n <> 2 then
    raise exception 'Expected the Kodak and Echo Dot cards with model pictures, found %', n;
  end if;
end $$;

commit;

select anchor, title, right(image_url, 40) as picture
from public.links
where section_id = '2775e69f-7f7e-4ed4-93eb-16bf609c5c28' and parent_id is null
  and anchor in ('kodak-smile-plus', 'echo-dot')
order by anchor;
