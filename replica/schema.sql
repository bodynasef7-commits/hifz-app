-- Hifz app: cloud schema (Supabase Postgres). Only needed for sync and groups.
-- The app is local-first: the same tables (minus RLS) live in on-device SQLite,
-- and rows sync up when the user is signed in. Quran text is NOT here: it ships
-- with the app as read-only data (words keyed by "surah:ayah:word").
-- Access rules: Postgres row level security on every table.

create extension if not exists btree_gist;

-- profiles: one row per auth user
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  locale text not null default 'ar' check (locale in ('ar','en')),
  settings jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- a recitation, test or listening session
create table sessions (
  id uuid primary key,                       -- generated on the device, so offline rows keep their id
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('recite','test','listen','external','manual')),
  from_word text not null,                   -- "2:255:1"
  to_word text not null,
  hidden boolean not null default false,     -- recited from memory: counts toward highlights
  temporary boolean not null default false,  -- never synced; kept here only for completeness
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_ms integer check (duration_ms >= 0),
  audio_shared boolean not null default false, -- audio stays on the device unless the user shares it
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ended_after_start check (ended_at is null or ended_at >= started_at)
);
create index on sessions (user_id, started_at desc);

-- one row per detected (or user-added) mistake
create table mistakes (
  id uuid primary key,
  session_id uuid not null references sessions(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade, -- denormalised for RLS and stats
  word_key text not null,                    -- "2:255:7"
  kind text not null check (kind in ('wrong','missed','skipped','tashkeel','peeked','added_by_user')),
  heard text,                                -- the units the model heard, for "what you said"
  at_ms integer check (at_ms >= 0),          -- offset into the session audio
  removed boolean not null default false,    -- user said the app was wrong; excluded from stats
  flagged boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on mistakes (session_id);
create index on mistakes (user_id, word_key);

-- tests
create table test_runs (
  id uuid primary key,
  session_id uuid not null unique references sessions(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  range_from text not null,
  range_to text not null,
  questions_planned smallint not null check (questions_planned between 1 and 100),
  lines_per_question smallint not null default 2 check (lines_per_question between 1 and 15),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on test_runs (user_id);

create table test_questions (
  id uuid primary key,
  test_run_id uuid not null references test_runs(id) on delete cascade,
  position smallint not null,
  start_word text not null,
  end_word text not null,
  result text not null default 'pending' check (result in ('pending','correct','wrong','skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (test_run_id, position)
);

-- what the user has memorized, as word ranges
create table memorized_ranges (
  id uuid primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  from_word text not null,
  to_word text not null,
  marked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on memorized_ranges (user_id);

create table goals (
  id uuid primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('memorize','revise','read','listen')),
  range_from text not null,
  range_to text not null,
  schedule jsonb not null,                   -- {"every":"day"} | {"every":"week","days":[5]} | {"by":"2027-03-01"}
  target_amount integer check (target_amount > 0),
  target_unit text check (target_unit in ('pages','ayat','minutes')),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on goals (user_id) where not archived;

create table bookmarks (
  id uuid primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  ayah_key text not null,                    -- "18:10"
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, ayah_key)
);

-- groups (halaqa / family): new, not in the original
create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  invite_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on groups (owner_id);

create table group_members (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'student' check (role in ('teacher','student')),
  share_progress boolean not null default true, -- a student can stop sharing at any time
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index on group_members (user_id);

-- ---------- row level security ----------
alter table profiles enable row level security;
alter table sessions enable row level security;
alter table mistakes enable row level security;
alter table test_runs enable row level security;
alter table test_questions enable row level security;
alter table memorized_ranges enable row level security;
alter table goals enable row level security;
alter table bookmarks enable row level security;
alter table groups enable row level security;
alter table group_members enable row level security;

-- true when the current user teaches a group that `student` shares progress with
create function teaches(student uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from group_members t
    join group_members s on s.group_id = t.group_id
    where t.user_id = auth.uid() and t.role = 'teacher'
      and s.user_id = student and s.share_progress
  );
$$;

create policy own_profile on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy teacher_reads_profile on profiles for select using (teaches(id));

-- the same pattern for every user-owned table: owner does everything, teacher reads
create policy own_rows on sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy teacher_reads on sessions for select using (teaches(user_id));
create policy own_rows on mistakes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy teacher_reads on mistakes for select using (teaches(user_id));
create policy own_rows on test_runs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy teacher_reads on test_runs for select using (teaches(user_id));
create policy own_rows on memorized_ranges for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy teacher_reads on memorized_ranges for select using (teaches(user_id));
create policy own_rows on goals for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows on bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy own_questions on test_questions for all
  using (exists (select 1 from test_runs r where r.id = test_run_id and r.user_id = auth.uid()))
  with check (exists (select 1 from test_runs r where r.id = test_run_id and r.user_id = auth.uid()));
create policy teacher_reads_questions on test_questions for select
  using (exists (select 1 from test_runs r where r.id = test_run_id and teaches(r.user_id)));

create policy members_read_group on groups for select
  using (owner_id = auth.uid() or exists (select 1 from group_members m where m.group_id = id and m.user_id = auth.uid()));
create policy owner_writes_group on groups for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy members_read_members on group_members for select
  using (exists (select 1 from group_members m where m.group_id = group_members.group_id and m.user_id = auth.uid()));
create policy member_updates_self on group_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy member_leaves on group_members for delete using (user_id = auth.uid());
create policy owner_manages_members on group_members for all
  using (exists (select 1 from groups g where g.id = group_id and g.owner_id = auth.uid()));

-- joining goes through this function only (no direct insert): the code is the secret
create function join_group(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  select id into gid from groups where invite_code = upper(trim(code));
  if gid is null then raise exception 'invalid_code'; end if;
  insert into group_members (group_id, user_id) values (gid, auth.uid())
    on conflict do nothing;
  return gid;
end $$;

-- the creator of a group is its first teacher
create function add_owner_as_teacher() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into group_members (group_id, user_id, role) values (new.id, new.owner_id, 'teacher');
  return new;
end $$;
create trigger group_owner_teacher after insert on groups
  for each row execute function add_owner_as_teacher();
