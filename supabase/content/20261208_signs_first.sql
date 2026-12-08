-- Signs on the Horizon first on /books and in the home-page book carousel (8 Dec 2026).
-- Its row moves above The Redacted Series (order 0; the series rows are 1-3) and its
-- group heading changes from "Standalone" to "The Complete Investigation".
-- The trilogy gift panel (anchors gift, gift-card) stays at the top of /books until
-- it is unpublished after the season. Safe to run more than once.

do $$
declare n int;
begin
  update public.links l
     set order_index = 0,
         group_label = 'The Complete Investigation'
    from public.sections s
    join public.hubs h on h.id = s.hub_id
   where l.section_id = s.id
     and h.username = 'imran'
     and s.slug = 'books'
     and l.anchor = 'signs-on-the-horizon'
     and l.parent_id is null;
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Expected to update 1 Signs on the Horizon row, updated %', n;
  end if;
end $$;

select l.anchor, l.order_index, l.group_label
  from public.links l
  join public.sections s on s.id = l.section_id
 where s.slug = 'books'
   and l.parent_id is null
 order by l.order_index;
