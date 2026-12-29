-- One more use of the assistant under meta[k] ('chat:<band>:<day>'), unless `cap` is reached: true when it was counted.
-- One statement decides, so two requests at once cannot both take the last one. The first use of a day clears the band's earlier days.
create or replace function public.chat_use(k text, cap integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into meta (key, value, updated_at) values (k, '1', now())
  on conflict (key) do update set value = (meta.value::integer + 1)::text, updated_at = now()
    where meta.value::integer < cap
  returning value::integer into n;
  if n = 1 then
    delete from meta where key like 'chat:%' and left(key, length(key) - 10) = left(k, length(k) - 10) and key <> k;
  end if;
  return n is not null and n <= cap;
end $$;
revoke all on function public.chat_use(text, integer) from public, anon, authenticated;
grant execute on function public.chat_use(text, integer) to service_role;
