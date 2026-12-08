-- Add a separate Kyowon HRD board. Existing meeting_* tables, rows, policies and RPCs are untouched.
-- Before applying: capture and verify a fresh private snapshot of all existing Board Q&A.
-- Apply once in the existing project's SQL editor as the project owner. This is one transaction.
begin;

create schema kyowon_private;
revoke all on schema kyowon_private from public, anon, authenticated;

create table public.kyowon_hrd_rooms (
  slug text primary key,
  title text not null,
  is_open boolean not null default false,
  created_at timestamptz not null default now()
);
insert into public.kyowon_hrd_rooms(slug,title,is_open)
values ('kyowon-hrd-2026','교원그룹 인재개발팀 · HRD와 AI 워크숍',true);

create table public.kyowon_hrd_questions (
  id uuid primary key default gen_random_uuid(),
  room_slug text not null references public.kyowon_hrd_rooms(slug) on delete restrict,
  category text not null check(category in ('trend','needs','design','content','operations','evaluation','report','other')),
  content text not null check(char_length(trim(content)) between 4 and 3000),
  status text not null default 'open' check(status in ('open','hidden')),
  reaction_count integer not null default 0 check(reaction_count>=0),
  reply_count integer not null default 0 check(reply_count>=0),
  created_at timestamptz not null default now(),
  unique(id,room_slug)
);
create index kyowon_hrd_questions_room_date on public.kyowon_hrd_questions(room_slug,created_at desc,id);
create table public.kyowon_hrd_replies (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null,
  room_slug text not null,
  content text not null check(char_length(trim(content)) between 2 and 2000),
  author_role text not null default 'participant' check(author_role in ('participant','facilitator')),
  created_at timestamptz not null default now(),
  foreign key(question_id,room_slug) references public.kyowon_hrd_questions(id,room_slug) on delete restrict
);
create index kyowon_hrd_replies_question_date on public.kyowon_hrd_replies(question_id,created_at,id);
create table public.kyowon_hrd_reactions (
  question_id uuid not null,
  room_slug text not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key(question_id,user_id),
  foreign key(question_id,room_slug) references public.kyowon_hrd_questions(id,room_slug) on delete restrict
);
create index kyowon_hrd_reactions_owner on public.kyowon_hrd_reactions(room_slug,user_id,question_id);

-- Anonymous authorship remains outside the exposed REST schema.
create table kyowon_private.question_authors (
  question_id uuid primary key references public.kyowon_hrd_questions(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default now()
);
create index kyowon_hrd_question_authors_user on kyowon_private.question_authors(user_id,recorded_at);
create table kyowon_private.reply_authors (
  reply_id uuid primary key references public.kyowon_hrd_replies(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default now()
);
create index kyowon_hrd_reply_authors_user on kyowon_private.reply_authors(user_id,recorded_at);
create table kyowon_private.facilitators (
  user_id uuid primary key references auth.users(id) on delete restrict,
  granted_at timestamptz not null default now()
);
-- Facilitator roles are assigned administratively, never by a participant's request.

create function kyowon_private.guard_question()
returns trigger language plpgsql security definer set search_path='' as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'Anonymous session required'; end if;
  if new.room_slug <> 'kyowon-hrd-2026' or not exists(
    select 1 from public.kyowon_hrd_rooms r where r.slug=new.room_slug and r.is_open
  ) then raise exception 'Question registration is closed'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,2026120901));
  select count(*) into n from kyowon_private.question_authors
    where user_id=auth.uid() and recorded_at>now()-interval '1 minute';
  if n>=3 then raise exception 'Question rate limit exceeded'; end if;
  new.status:='open';new.reaction_count:=0;new.reply_count:=0;new.created_at:=now();
  return new;
end;$$;
create function kyowon_private.record_question()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into kyowon_private.question_authors(question_id,user_id) values(new.id,auth.uid());
  return new;
end;$$;
create trigger kyowon_hrd_question_guard before insert on public.kyowon_hrd_questions
for each row execute function kyowon_private.guard_question();
create trigger kyowon_hrd_question_author after insert on public.kyowon_hrd_questions
for each row execute function kyowon_private.record_question();

create function kyowon_private.guard_reply()
returns trigger language plpgsql security definer set search_path='' as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'Anonymous session required'; end if;
  if not exists(select 1 from public.kyowon_hrd_questions q
    join public.kyowon_hrd_rooms r on r.slug=q.room_slug
    where q.id=new.question_id and q.room_slug=new.room_slug
      and r.slug='kyowon-hrd-2026' and r.is_open and q.status='open'
  ) then raise exception 'Reply registration is closed'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,2026120902));
  select count(*) into n from kyowon_private.reply_authors
    where user_id=auth.uid() and recorded_at>now()-interval '1 minute';
  if n>=8 then raise exception 'Reply rate limit exceeded'; end if;
  new.author_role:=case when exists(select 1 from kyowon_private.facilitators
    where user_id=auth.uid()) then 'facilitator' else 'participant' end;
  new.created_at:=now();
  return new;
end;$$;
create function kyowon_private.record_reply()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into kyowon_private.reply_authors(reply_id,user_id) values(new.id,auth.uid());
  update public.kyowon_hrd_questions set reply_count=reply_count+1 where id=new.question_id;
  return new;
end;$$;
create trigger kyowon_hrd_reply_guard before insert on public.kyowon_hrd_replies
for each row execute function kyowon_private.guard_reply();
create trigger kyowon_hrd_reply_author after insert on public.kyowon_hrd_replies
for each row execute function kyowon_private.record_reply();

create function kyowon_private.guard_reaction()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Anonymous session required'; end if;
  new.user_id:=auth.uid();new.created_at:=now();return new;
end;$$;
create function kyowon_private.count_reactions()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.kyowon_hrd_questions set reaction_count=greatest(0,reaction_count+
    case when tg_op='INSERT' then 1 else -1 end)
  where id=case when tg_op='INSERT' then new.question_id else old.question_id end;
  return coalesce(new,old);
end;$$;
create trigger kyowon_hrd_reaction_guard before insert on public.kyowon_hrd_reactions
for each row execute function kyowon_private.guard_reaction();
create trigger kyowon_hrd_reaction_count after insert or delete on public.kyowon_hrd_reactions
for each row execute function kyowon_private.count_reactions();

alter table public.kyowon_hrd_rooms enable row level security;
alter table public.kyowon_hrd_questions enable row level security;
alter table public.kyowon_hrd_replies enable row level security;
alter table public.kyowon_hrd_reactions enable row level security;
alter table kyowon_private.question_authors enable row level security;
alter table kyowon_private.reply_authors enable row level security;
alter table kyowon_private.facilitators enable row level security;

revoke all on public.kyowon_hrd_rooms,public.kyowon_hrd_questions,public.kyowon_hrd_replies,public.kyowon_hrd_reactions from anon,authenticated;
grant select on public.kyowon_hrd_rooms,public.kyowon_hrd_questions,public.kyowon_hrd_replies to anon,authenticated;
grant insert on public.kyowon_hrd_questions,public.kyowon_hrd_replies to authenticated;
grant select,insert,delete on public.kyowon_hrd_reactions to authenticated;
revoke all on kyowon_private.question_authors,kyowon_private.reply_authors,kyowon_private.facilitators from public,anon,authenticated;
revoke all on all functions in schema kyowon_private from public,anon,authenticated;

create policy kyowon_hrd_room_read on public.kyowon_hrd_rooms
for select to anon,authenticated using(slug='kyowon-hrd-2026');
create policy kyowon_hrd_question_read on public.kyowon_hrd_questions
for select to anon,authenticated using(room_slug='kyowon-hrd-2026' and status='open');
create policy kyowon_hrd_question_insert on public.kyowon_hrd_questions
for insert to authenticated with check(
  room_slug='kyowon-hrd-2026' and auth.uid() is not null and
  exists(select 1 from public.kyowon_hrd_rooms r where r.slug=room_slug and r.is_open)
);
create policy kyowon_hrd_reply_read on public.kyowon_hrd_replies
for select to anon,authenticated using(
  room_slug='kyowon-hrd-2026' and exists(select 1 from public.kyowon_hrd_questions q
    where q.id=question_id and q.room_slug=kyowon_hrd_replies.room_slug and q.status='open')
);
create policy kyowon_hrd_reply_insert on public.kyowon_hrd_replies
for insert to authenticated with check(
  auth.uid() is not null and room_slug='kyowon-hrd-2026' and
  exists(select 1 from public.kyowon_hrd_rooms r where r.slug=room_slug and r.is_open) and
  exists(select 1 from public.kyowon_hrd_questions q where q.id=question_id and q.status='open')
);
create policy kyowon_hrd_reaction_read_self on public.kyowon_hrd_reactions
for select to authenticated using(user_id=(select auth.uid()) and room_slug='kyowon-hrd-2026');
create policy kyowon_hrd_reaction_insert on public.kyowon_hrd_reactions
for insert to authenticated with check(
  user_id=(select auth.uid()) and room_slug='kyowon-hrd-2026' and
  exists(select 1 from public.kyowon_hrd_rooms r where r.slug=room_slug and r.is_open) and
  exists(select 1 from public.kyowon_hrd_questions q where q.id=question_id and q.status='open')
);
create policy kyowon_hrd_reaction_delete_self on public.kyowon_hrd_reactions
for delete to authenticated using(
  user_id=(select auth.uid()) and room_slug='kyowon-hrd-2026' and
  exists(select 1 from public.kyowon_hrd_rooms r where r.slug=room_slug and r.is_open)
);
-- No participant UPDATE/DELETE permission exists for questions or answers.

do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    alter publication supabase_realtime add table public.kyowon_hrd_questions;
    alter publication supabase_realtime add table public.kyowon_hrd_replies;
  end if;
end;$$;
commit;
