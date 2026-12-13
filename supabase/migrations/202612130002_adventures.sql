begin;

-- Store a compact, private snapshot separately from feed and library queries.
create table public.quest_memories (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.quests(id) on delete cascade,
  neighborhood text not null default '' check (length(neighborhood) <= 80),
  reflection text not null default '' check (length(reflection) <= 1500),
  photo text check (length(photo) <= 600000 and photo like 'data:image/jpeg;base64,%'),
  primary key (user_id, plan_id)
);
alter table public.quest_memories enable row level security;
revoke all on public.quest_memories from public, anon, authenticated;
grant select, insert, update, delete on public.quest_memories to authenticated;
create policy "Personal memories" on public.quest_memories to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select from public.plan_marks m where m.user_id = auth.uid()
      and m.plan_id = quest_memories.plan_id and m.kind = 'completed'
  ));

alter table public.plan_invitations add column meetup timestamptz,
  add column available boolean;

create function public.my_meetups()
returns table(plan_id uuid, sender_id uuid, recipient_id uuid, local_time text, available boolean)
language sql stable security definer set search_path = '' as $$
  select i.plan_id, i.sender_id, i.recipient_id,
    to_char(i.meetup at time zone 'America/New_York', 'YYYY-MM-DD"T"HH24:MI'), i.available
  from public.plan_invitations i where auth.uid() in (i.sender_id, i.recipient_id)
    and i.status <> 'declined';
$$;

create function public.schedule_meetup(p_plan uuid, host uuid, proposed text, answer boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  viewer uuid := auth.uid();
  moment timestamptz := proposed::timestamp at time zone 'America/New_York';
begin
  if viewer is null or moment is null or moment <= now() or
    to_char(moment at time zone 'America/New_York', 'YYYY-MM-DD"T"HH24:MI') <> proposed then
    raise exception 'Choose a future New York time.';
  end if;
  if viewer = host and answer is null then
    update public.plan_invitations set
      available = case when meetup = moment then available end, meetup = moment
      where sender_id = viewer and plan_id = p_plan and status <> 'declined';
  elsif answer is not null then
    update public.plan_invitations set available = answer
      where sender_id = host and recipient_id = viewer and plan_id = p_plan
        and meetup = moment and status = 'accepted';
  end if;
  if not found then raise exception 'Invitation or proposed time changed.'; end if;
end $$;
revoke all on function public.my_meetups(), public.schedule_meetup(uuid,uuid,text,boolean) from public, anon;
grant execute on function public.my_meetups(), public.schedule_meetup(uuid,uuid,text,boolean) to authenticated;
commit;
