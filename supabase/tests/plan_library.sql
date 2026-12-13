-- Temporary fixtures for a migrated Supabase project.
begin;
insert into auth.users(id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000003');
insert into public.generation_requests(id,user_id,system_prompt,prompt)
values ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001','test','test');
insert into public.quests(id,creator_id,title,caption,plan,neighborhood,mood,model)
values ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001','Test','Test caption','Test plan','Queens','Quiet solo reset','test');
insert into public.friend_requests(sender_id,recipient_id,accepted) values
  ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002',false),
  ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',true);
insert into public.plan_invitations(plan_id,sender_id,recipient_id)
values ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
insert into public.plan_marks(plan_id,kind) values
  ('00000000-0000-4000-8000-000000000004','saved'),
  ('00000000-0000-4000-8000-000000000004','completed');
do $$ begin
  assert public.pending_notifications() = 2;
  assert (select count(*) from public.plan_marks) = 2;
  perform public.respond_to_plan_invitation('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001','accepted');
  assert public.pending_notifications() = 1;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
do $$ begin
  assert public.pending_notifications() = 0;
  assert not exists (select from public.plan_marks);
  delete from public.plan_marks;
  assert not found;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
delete from public.plan_marks where kind='saved';
do $$ begin
  assert (select kind from public.plan_marks) = 'completed';
end $$;
insert into public.quest_memories(plan_id,reflection)
values ('00000000-0000-4000-8000-000000000004','private')
on conflict(user_id,plan_id) do update set reflection=excluded.reflection;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
do $$ begin
  assert not exists (select from public.quest_memories);
  perform public.schedule_meetup('00000000-0000-4000-8000-000000000004',auth.uid(),'2099-04-12T10:30',null);
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$ begin
  assert (select local_time from public.my_meetups()) = '2099-04-12T10:30';
  perform public.schedule_meetup('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001','2099-04-12T10:30',true);
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
do $$ begin
  assert (select available from public.my_meetups());
  perform public.schedule_meetup('00000000-0000-4000-8000-000000000004',auth.uid(),'2099-04-12T11:30',null);
  assert (select available from public.my_meetups()) is null;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000003';
do $$ begin
  assert not exists (select from public.my_meetups());
end $$;
rollback;
