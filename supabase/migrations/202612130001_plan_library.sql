begin;

create table public.plan_marks (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.quests(id) on delete cascade,
  kind text not null check (kind in ('saved', 'completed')),
  created_at timestamptz not null default now(),
  primary key (user_id, plan_id, kind)
);
alter table public.plan_marks enable row level security;
revoke all on public.plan_marks from public, anon, authenticated;
grant select, delete, insert (plan_id, kind) on public.plan_marks to authenticated;
create policy "Manage personal plan marks" on public.plan_marks
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create function public.pending_notifications() returns bigint
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.friend_requests
          where recipient_id = auth.uid() and not accepted)
       + (select count(*) from public.plan_invitations
          where recipient_id = auth.uid() and status = 'pending');
$$;
revoke all on function public.pending_notifications() from public, anon;
grant execute on function public.pending_notifications() to authenticated;

commit;
