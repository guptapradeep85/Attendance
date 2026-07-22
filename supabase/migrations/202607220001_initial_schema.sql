-- AKGEC Faculty Attendance Manager
-- Initial PostgreSQL schema, transactional APIs, indexes, and Row-Level Security.

create extension if not exists pgcrypto;
create extension if not exists citext;

create type public.app_role as enum ('super_admin', 'faculty');
create type public.account_status as enum ('pending', 'active', 'deactivated');
create type public.group_type as enum ('theory', 'lab');
create type public.subject_type as enum ('Theory', 'Lab', 'Elective', 'Audit', 'Internship', 'Project');
create type public.sub_batch as enum ('A', 'B', 'C', 'D');
create type public.attendance_status as enum ('P', 'A', 'PC');
create type public.attendance_session_status as enum ('draft', 'final');
create type public.followup_status as enum ('Pending', 'Student Contacted', 'Parent Contacted', 'Mentor Informed', 'HOD Informed', 'Resolved');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email citext not null unique,
  phone text check (phone is null or phone ~ '^\+?[0-9]{10,15}$'),
  department text not null default 'Department of Computer Science and Engineering',
  role public.app_role not null default 'faculty',
  account_status public.account_status not null default 'pending',
  privacy_acknowledged_at timestamptz,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 4 and 30),
  start_date date not null,
  end_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint academic_session_dates check (end_date > start_date)
);

create table public.class_groups (
  id uuid primary key default gen_random_uuid(),
  academic_session_id uuid not null references public.academic_sessions(id) on delete restrict,
  year_level text not null check (year_level in ('2nd Year', '3rd Year', '4th Year')),
  semester text not null check (semester in ('III', 'IV', 'V', 'VI', 'VII', 'VIII')),
  programme text not null,
  section_name text not null,
  group_type public.group_type not null default 'theory',
  lab_group_name text,
  created_by uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint class_group_lab_name check (
    (group_type = 'theory' and lab_group_name is null)
    or (group_type = 'lab' and lab_group_name is not null and char_length(trim(lab_group_name)) > 0)
  )
);
create unique index class_groups_identity_uidx on public.class_groups (
  academic_session_id, year_level, semester, programme, section_name, group_type, coalesce(lab_group_name, '')
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  year_level text not null check (year_level in ('2nd Year', '3rd Year', '4th Year')),
  semester text not null check (semester in ('III', 'IV', 'V', 'VI', 'VII', 'VIII')),
  subject_code citext not null,
  subject_name text not null,
  subject_type public.subject_type not null,
  batch_based boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (year_level, semester, subject_code)
);

create table public.faculty_assignments (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.profiles(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  class_group_id uuid not null references public.class_groups(id) on delete restrict,
  assigned_by uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  unique (faculty_id, subject_id, class_group_id)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  academic_session_id uuid not null references public.academic_sessions(id) on delete restrict,
  roll_number citext not null,
  university_roll_number citext,
  admission_number citext,
  name text not null check (char_length(trim(name)) between 2 and 160),
  admission_type text,
  email citext,
  phone text check (phone is null or phone ~ '^\+?[0-9]{10,15}$'),
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (academic_session_id, roll_number)
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  class_group_id uuid not null references public.class_groups(id) on delete restrict,
  serial_number integer check (serial_number is null or serial_number > 0),
  sub_batch public.sub_batch,
  active boolean not null default true,
  imported_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (student_id, class_group_id)
);

create table public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  faculty_assignment_id uuid not null references public.faculty_assignments(id) on delete restrict,
  attendance_date date not null,
  period text not null default '',
  lecture_number text,
  start_time time,
  end_time time,
  topic text check (topic is null or char_length(topic) <= 500),
  session_status public.attendance_session_status not null default 'draft',
  created_by uuid not null references public.profiles(id) on delete restrict,
  last_modified_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint attendance_time_order check (start_time is null or end_time is null or end_time > start_time),
  unique (faculty_assignment_id, attendance_date, period)
);

create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  attendance_session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  enrollment_id uuid not null references public.enrollments(id) on delete restrict,
  attendance_status public.attendance_status not null,
  remarks text check (remarks is null or char_length(remarks) <= 500),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (attendance_session_id, enrollment_id)
);

create table public.followups (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  faculty_assignment_id uuid not null references public.faculty_assignments(id) on delete restrict,
  followup_status public.followup_status not null default 'Pending',
  remarks text check (remarks is null or char_length(remarks) <= 2000),
  contacted_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (student_id, faculty_assignment_id)
);

create table public.imports (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.profiles(id) on delete restrict,
  file_name text not null,
  import_type text not null,
  total_rows integer not null default 0 check (total_rows >= 0),
  added_rows integer not null default 0 check (added_rows >= 0),
  updated_rows integer not null default 0 check (updated_rows >= 0),
  skipped_rows integer not null default 0 check (skipped_rows >= 0),
  error_details jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  timestamp timestamptz not null default timezone('utc', now())
);

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.app_settings (key, value) values
  ('faculty_auto_approval', 'false'::jsonb),
  ('allow_future_attendance', 'false'::jsonb),
  ('default_timezone', '"Asia/Kolkata"'::jsonb),
  ('low_attendance_threshold', '75'::jsonb)
on conflict do nothing;

create index profiles_auth_user_idx on public.profiles(auth_user_id);
create index profiles_status_role_idx on public.profiles(account_status, role);
create index class_groups_session_idx on public.class_groups(academic_session_id, year_level, semester, section_name);
create index subjects_filter_idx on public.subjects(year_level, semester, is_active);
create index faculty_assignments_faculty_idx on public.faculty_assignments(faculty_id, is_active);
create index faculty_assignments_group_idx on public.faculty_assignments(class_group_id, is_active);
create index students_roll_idx on public.students(academic_session_id, roll_number);
create index students_name_idx on public.students using gin (to_tsvector('simple', name));
create index enrollments_group_idx on public.enrollments(class_group_id, active, serial_number);
create index enrollments_student_idx on public.enrollments(student_id);
create index attendance_sessions_assignment_date_idx on public.attendance_sessions(faculty_assignment_id, attendance_date desc, session_status);
create index attendance_records_session_idx on public.attendance_records(attendance_session_id);
create index attendance_records_enrollment_idx on public.attendance_records(enrollment_id);
create index followups_assignment_status_idx on public.followups(faculty_assignment_id, followup_status);
create index audit_logs_timestamp_idx on public.audit_logs(timestamp desc);
create index audit_logs_entity_idx on public.audit_logs(entity_type, entity_id);

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger academic_sessions_updated_at before update on public.academic_sessions for each row execute function public.set_updated_at();
create trigger class_groups_updated_at before update on public.class_groups for each row execute function public.set_updated_at();
create trigger subjects_updated_at before update on public.subjects for each row execute function public.set_updated_at();
create trigger students_updated_at before update on public.students for each row execute function public.set_updated_at();
create trigger enrollments_updated_at before update on public.enrollments for each row execute function public.set_updated_at();
create trigger attendance_sessions_updated_at before update on public.attendance_sessions for each row execute function public.set_updated_at();
create trigger attendance_records_updated_at before update on public.attendance_records for each row execute function public.set_updated_at();
create trigger followups_updated_at before update on public.followups for each row execute function public.set_updated_at();
create trigger app_settings_updated_at before update on public.app_settings for each row execute function public.set_updated_at();

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public, auth
as $$ select id from public.profiles where auth_user_id = auth.uid() limit 1 $$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles
    where auth_user_id = auth.uid() and role = 'super_admin' and account_status = 'active'
  )
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (select 1 from public.profiles where auth_user_id = auth.uid() and account_status = 'active')
$$;

create or replace function public.has_assignment(p_assignment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_super_admin() or exists (
    select 1 from public.faculty_assignments
    where id = p_assignment_id and faculty_id = public.current_profile_id() and is_active
  )
$$;

create or replace function public.has_class_group(p_class_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_super_admin() or exists (
    select 1 from public.faculty_assignments
    where class_group_id = p_class_group_id and faculty_id = public.current_profile_id() and is_active
  )
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_auto_approve boolean := false;
begin
  select coalesce((value #>> '{}')::boolean, false) into v_auto_approve
  from public.app_settings where key = 'faculty_auto_approval';

  insert into public.profiles (
    auth_user_id, full_name, email, phone, department, account_status, privacy_acknowledged_at
  ) values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'department'), ''), 'Department of Computer Science and Engineering'),
    case when v_auto_approve then 'active'::public.account_status else 'pending'::public.account_status end,
    case when coalesce((new.raw_user_meta_data ->> 'privacy_acknowledged')::boolean, false) then timezone('utc', now()) else null end
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.prevent_audit_mutation()
returns trigger language plpgsql set search_path = public as $$
begin
  raise exception 'Audit logs are immutable';
end;
$$;
create trigger audit_logs_immutable before update or delete on public.audit_logs for each row execute function public.prevent_audit_mutation();

create or replace function public.create_audit_log(
  p_action text,
  p_entity_type text,
  p_entity_id uuid default null,
  p_old_values jsonb default null,
  p_new_values jsonb default null
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_values, new_values)
  values(public.current_profile_id(), p_action, p_entity_type, p_entity_id, p_old_values, p_new_values)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.approve_faculty(p_profile_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare v_old public.profiles;
begin
  if not public.is_super_admin() then raise exception 'Administrator permission required'; end if;
  if p_status not in ('active', 'deactivated', 'pending') then raise exception 'Invalid account status'; end if;
  select * into v_old from public.profiles where id = p_profile_id for update;
  if not found then raise exception 'Faculty profile not found'; end if;
  update public.profiles set account_status = p_status::public.account_status where id = p_profile_id;
  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_values, new_values)
  values(public.current_profile_id(), 'FACULTY_STATUS_CHANGED', 'profiles', p_profile_id, to_jsonb(v_old), jsonb_build_object('account_status', p_status));
end;
$$;

create or replace function public.save_attendance_session(p_session jsonb, p_records jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_profile_id uuid := public.current_profile_id();
  v_session_id uuid;
  v_assignment_id uuid := (p_session ->> 'faculty_assignment_id')::uuid;
  v_date date := (p_session ->> 'attendance_date')::date;
  v_period text := coalesce(trim(p_session ->> 'period'), '');
  v_status public.attendance_session_status := coalesce(p_session ->> 'session_status', 'draft')::public.attendance_session_status;
  v_allow_future boolean := false;
  v_class_group_id uuid;
  v_old jsonb;
  v_row jsonb;
begin
  if v_profile_id is null or not public.is_active_user() then raise exception 'Active account required'; end if;
  if not public.has_assignment(v_assignment_id) then raise exception 'Assignment access denied'; end if;
  select class_group_id into v_class_group_id from public.faculty_assignments where id = v_assignment_id and is_active;
  if v_class_group_id is null then raise exception 'Active faculty assignment not found'; end if;

  select coalesce((value #>> '{}')::boolean, false) into v_allow_future
  from public.app_settings where key = 'allow_future_attendance';
  if v_date > (now() at time zone 'Asia/Kolkata')::date and not (public.is_super_admin() and v_allow_future) then
    raise exception 'Future attendance is not permitted';
  end if;

  if p_session ? 'id' and nullif(p_session ->> 'id', '') is not null then
    v_session_id := (p_session ->> 'id')::uuid;
    select to_jsonb(s) into v_old from public.attendance_sessions s where id = v_session_id for update;
    if v_old is null then raise exception 'Attendance session not found'; end if;
    if not public.has_assignment((v_old ->> 'faculty_assignment_id')::uuid) then raise exception 'Attendance access denied'; end if;
    update public.attendance_sessions set
      faculty_assignment_id = v_assignment_id,
      attendance_date = v_date,
      period = v_period,
      lecture_number = nullif(trim(p_session ->> 'lecture_number'), ''),
      start_time = nullif(p_session ->> 'start_time', '')::time,
      end_time = nullif(p_session ->> 'end_time', '')::time,
      topic = nullif(trim(p_session ->> 'topic'), ''),
      session_status = v_status,
      last_modified_by = v_profile_id
    where id = v_session_id;
  else
    insert into public.attendance_sessions(
      faculty_assignment_id, attendance_date, period, lecture_number, start_time, end_time, topic,
      session_status, created_by, last_modified_by
    ) values (
      v_assignment_id, v_date, v_period, nullif(trim(p_session ->> 'lecture_number'), ''),
      nullif(p_session ->> 'start_time', '')::time, nullif(p_session ->> 'end_time', '')::time,
      nullif(trim(p_session ->> 'topic'), ''), v_status, v_profile_id, v_profile_id
    ) returning id into v_session_id;
  end if;

  if jsonb_typeof(p_records) <> 'array' then raise exception 'Attendance records must be an array'; end if;
  if v_status = 'final' and exists (select 1 from jsonb_array_elements(p_records) r where nullif(r ->> 'attendance_status', '') is null) then
    raise exception 'Every student must be marked before finalization';
  end if;

  for v_row in select * from jsonb_array_elements(p_records)
  loop
    if not exists (
      select 1 from public.enrollments e
      where e.id = (v_row ->> 'enrollment_id')::uuid and e.class_group_id = v_class_group_id
    ) then raise exception 'Enrollment does not belong to this class group'; end if;

    if nullif(v_row ->> 'attendance_status', '') is null then
      delete from public.attendance_records
      where attendance_session_id = v_session_id and enrollment_id = (v_row ->> 'enrollment_id')::uuid;
    else
      insert into public.attendance_records(attendance_session_id, enrollment_id, attendance_status, remarks)
      values(v_session_id, (v_row ->> 'enrollment_id')::uuid, (v_row ->> 'attendance_status')::public.attendance_status, nullif(trim(v_row ->> 'remarks'), ''))
      on conflict(attendance_session_id, enrollment_id) do update set
        attendance_status = excluded.attendance_status,
        remarks = excluded.remarks,
        updated_at = timezone('utc', now());
    end if;
  end loop;

  delete from public.attendance_records ar
  where ar.attendance_session_id = v_session_id
    and not exists (select 1 from jsonb_array_elements(p_records) r where (r ->> 'enrollment_id')::uuid = ar.enrollment_id);

  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_values, new_values)
  values(v_profile_id, case when v_old is null then 'ATTENDANCE_CREATED' when v_status = 'final' then 'ATTENDANCE_FINALIZED' else 'ATTENDANCE_UPDATED' end,
    'attendance_sessions', v_session_id, v_old, p_session || jsonb_build_object('record_count', jsonb_array_length(p_records)));
  return v_session_id;
exception
  when unique_violation then raise exception 'A session already exists for this assignment, date, and period';
end;
$$;

create or replace function public.import_students(p_class_group_id uuid, p_file_name text, p_students jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_profile_id uuid := public.current_profile_id();
  v_session_id uuid;
  v_student_id uuid;
  v_enrollment_id uuid;
  v_group public.class_groups;
  v_ab_group_id uuid;
  v_cd_group_id uuid;
  v_item jsonb;
  v_added integer := 0;
  v_updated integer := 0;
  v_skipped integer := 0;
begin
  if v_profile_id is null or not public.is_active_user() then raise exception 'Active account required'; end if;
  if not public.has_class_group(p_class_group_id) then raise exception 'Class group access denied'; end if;
  if jsonb_typeof(p_students) <> 'array' then raise exception 'Student data must be an array'; end if;
  select academic_session_id into v_session_id from public.class_groups where id = p_class_group_id and is_active;
  if v_session_id is null then raise exception 'Active class group not found'; end if;

  for v_item in select * from jsonb_array_elements(p_students)
  loop
    if nullif(trim(v_item ->> 'rollNumber'), '') is null or nullif(trim(v_item ->> 'name'), '') is null then
      v_skipped := v_skipped + 1;
      continue;
    end if;
    select id into v_student_id from public.students
    where academic_session_id = v_session_id and roll_number = trim(v_item ->> 'rollNumber') for update;
    if v_student_id is null then
      insert into public.students(academic_session_id, roll_number, university_roll_number, admission_number, name, admission_type, email, phone, active)
      values(v_session_id, trim(v_item ->> 'rollNumber'), nullif(trim(v_item ->> 'universityRollNumber'), ''), nullif(trim(v_item ->> 'admissionNumber'), ''),
        trim(v_item ->> 'name'), nullif(trim(v_item ->> 'admissionType'), ''), nullif(trim(v_item ->> 'email'), ''), nullif(trim(v_item ->> 'phone'), ''),
        coalesce((v_item ->> 'active')::boolean, true)) returning id into v_student_id;
      v_added := v_added + 1;
    else
      update public.students set
        university_roll_number = coalesce(nullif(trim(v_item ->> 'universityRollNumber'), ''), university_roll_number),
        admission_number = coalesce(nullif(trim(v_item ->> 'admissionNumber'), ''), admission_number),
        name = trim(v_item ->> 'name'), admission_type = nullif(trim(v_item ->> 'admissionType'), ''),
        email = nullif(trim(v_item ->> 'email'), ''), phone = nullif(trim(v_item ->> 'phone'), ''),
        active = coalesce((v_item ->> 'active')::boolean, active)
      where id = v_student_id;
      v_updated := v_updated + 1;
    end if;

    insert into public.enrollments(student_id, class_group_id, serial_number, sub_batch, active, imported_by)
    values(v_student_id, p_class_group_id, nullif(v_item ->> 'serialNumber', '')::integer, nullif(v_item ->> 'subBatch', '')::public.sub_batch,
      coalesce((v_item ->> 'active')::boolean, true), v_profile_id)
    on conflict(student_id, class_group_id) do update set
      serial_number = coalesce(excluded.serial_number, public.enrollments.serial_number),
      sub_batch = case
        when exists (select 1 from public.attendance_records ar where ar.enrollment_id = public.enrollments.id)
          and excluded.sub_batch is distinct from public.enrollments.sub_batch
          then public.enrollments.sub_batch
        else coalesce(excluded.sub_batch, public.enrollments.sub_batch)
      end,
      active = excluded.active, imported_by = v_profile_id, updated_at = timezone('utc', now())
    returning id into v_enrollment_id;
  end loop;

  select * into v_group from public.class_groups where id = p_class_group_id;
  if v_group.group_type = 'theory' then
    select id into v_ab_group_id from public.class_groups
    where academic_session_id = v_group.academic_session_id and year_level = v_group.year_level and semester = v_group.semester
      and programme = v_group.programme and section_name = v_group.section_name and group_type = 'lab'
      and lab_group_name = v_group.section_name || '(A+B)';
    if v_ab_group_id is null then
      insert into public.class_groups(academic_session_id, year_level, semester, programme, section_name, group_type, lab_group_name, created_by)
      values(v_group.academic_session_id, v_group.year_level, v_group.semester, v_group.programme, v_group.section_name, 'lab', v_group.section_name || '(A+B)', v_profile_id)
      returning id into v_ab_group_id;
    end if;
    select id into v_cd_group_id from public.class_groups
    where academic_session_id = v_group.academic_session_id and year_level = v_group.year_level and semester = v_group.semester
      and programme = v_group.programme and section_name = v_group.section_name and group_type = 'lab'
      and lab_group_name = v_group.section_name || '(C+D)';
    if v_cd_group_id is null then
      insert into public.class_groups(academic_session_id, year_level, semester, programme, section_name, group_type, lab_group_name, created_by)
      values(v_group.academic_session_id, v_group.year_level, v_group.semester, v_group.programme, v_group.section_name, 'lab', v_group.section_name || '(C+D)', v_profile_id)
      returning id into v_cd_group_id;
    end if;

    insert into public.enrollments(student_id, class_group_id, serial_number, sub_batch, active, imported_by)
    select e.student_id,
      case when e.sub_batch in ('A', 'B') then v_ab_group_id else v_cd_group_id end,
      e.serial_number, e.sub_batch, e.active, v_profile_id
    from public.enrollments e
    where e.class_group_id = p_class_group_id and e.sub_batch is not null
    on conflict(student_id, class_group_id) do update set
      serial_number = excluded.serial_number,
      sub_batch = case
        when exists (select 1 from public.attendance_records ar where ar.enrollment_id = public.enrollments.id)
          then public.enrollments.sub_batch
        else excluded.sub_batch
      end,
      active = excluded.active,
      imported_by = v_profile_id,
      updated_at = timezone('utc', now());
  end if;

  insert into public.imports(faculty_id, file_name, import_type, total_rows, added_rows, updated_rows, skipped_rows)
  values(v_profile_id, p_file_name, 'student_roster', jsonb_array_length(p_students), v_added, v_updated, v_skipped);
  insert into public.audit_logs(user_id, action, entity_type, entity_id, new_values)
  values(v_profile_id, 'STUDENT_IMPORT', 'class_groups', p_class_group_id, jsonb_build_object('file_name', p_file_name, 'added', v_added, 'updated', v_updated, 'skipped', v_skipped));
  return jsonb_build_object('added', v_added, 'updated', v_updated, 'skipped', v_skipped, 'total', jsonb_array_length(p_students));
end;
$$;

create or replace view public.attendance_summary
with (security_invoker = true)
as
select
  s.faculty_assignment_id,
  r.enrollment_id,
  e.student_id,
  count(*) filter (where r.attendance_status = 'P')::integer as p_count,
  count(*) filter (where r.attendance_status = 'PC')::integer as pc_count,
  count(*) filter (where r.attendance_status = 'A')::integer as a_count,
  count(*)::integer as conducted,
  count(*) filter (where r.attendance_status in ('P', 'PC'))::integer as present_count,
  round(100.0 * count(*) filter (where r.attendance_status in ('P', 'PC')) / nullif(count(*), 0), 2) as attendance_percentage
from public.attendance_sessions s
join public.attendance_records r on r.attendance_session_id = s.id
join public.enrollments e on e.id = r.enrollment_id
where s.session_status = 'final'
group by s.faculty_assignment_id, r.enrollment_id, e.student_id;

create or replace function public.delete_attendance_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare v_session public.attendance_sessions;
begin
  select * into v_session from public.attendance_sessions where id = p_session_id for update;
  if not found then raise exception 'Attendance session not found'; end if;
  if not public.has_assignment(v_session.faculty_assignment_id) then raise exception 'Attendance access denied'; end if;
  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_values)
  values(public.current_profile_id(), 'ATTENDANCE_DELETED', 'attendance_sessions', p_session_id, to_jsonb(v_session));
  delete from public.attendance_sessions where id = p_session_id;
end;
$$;

create or replace function public.update_student_profile(p_student_id uuid, p_values jsonb)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare v_old public.students;
begin
  if not public.is_active_user() then raise exception 'Active account required'; end if;
  if not (public.is_super_admin() or exists (
    select 1 from public.enrollments e join public.faculty_assignments fa on fa.class_group_id = e.class_group_id
    where e.student_id = p_student_id and fa.faculty_id = public.current_profile_id() and fa.is_active
  )) then raise exception 'Student access denied'; end if;
  select * into v_old from public.students where id = p_student_id for update;
  if not found then raise exception 'Student not found'; end if;
  update public.students set
    roll_number = coalesce(nullif(trim(p_values ->> 'roll_number'), ''), roll_number),
    university_roll_number = nullif(trim(p_values ->> 'university_roll_number'), ''),
    admission_number = nullif(trim(p_values ->> 'admission_number'), ''),
    name = coalesce(nullif(trim(p_values ->> 'name'), ''), name),
    admission_type = nullif(trim(p_values ->> 'admission_type'), ''),
    email = nullif(trim(p_values ->> 'email'), ''),
    phone = nullif(trim(p_values ->> 'phone'), '')
  where id = p_student_id;
  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_values, new_values)
  values(public.current_profile_id(), 'STUDENT_UPDATED', 'students', p_student_id, to_jsonb(v_old), p_values);
end;
$$;

create or replace function public.set_enrollment_active(p_enrollment_id uuid, p_active boolean)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare v_enrollment public.enrollments;
begin
  select * into v_enrollment from public.enrollments where id = p_enrollment_id for update;
  if not found then raise exception 'Enrollment not found'; end if;
  if not public.has_class_group(v_enrollment.class_group_id) then raise exception 'Class group access denied'; end if;
  update public.enrollments set active = p_active where id = p_enrollment_id;
  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_values, new_values)
  values(public.current_profile_id(), case when p_active then 'STUDENT_ACTIVATED' else 'STUDENT_DEACTIVATED' end,
    'enrollments', p_enrollment_id, jsonb_build_object('active', v_enrollment.active), jsonb_build_object('active', p_active));
end;
$$;

create or replace function public.import_legacy_backup(p_backup jsonb, p_mapping jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_profile_id uuid := public.current_profile_id();
  v_item jsonb;
  v_student_id uuid;
  v_enrollment_id uuid;
  v_group_id uuid;
  v_session_id uuid;
  v_assignment_id uuid;
  v_academic_session_id uuid;
  v_students integer := 0;
  v_sessions integer := 0;
  v_records integer := 0;
  v_followups integer := 0;
  v_errors jsonb := '[]'::jsonb;
  v_key text;
begin
  if not public.is_active_user() then raise exception 'Active account required'; end if;
  if jsonb_typeof(p_backup -> 'students') <> 'array' or jsonb_typeof(p_backup -> 'sessions') <> 'array' or jsonb_typeof(p_backup -> 'records') <> 'array' then
    raise exception 'Invalid legacy backup structure';
  end if;
  create temporary table legacy_student_map(old_id text primary key, enrollment_id uuid, student_id uuid) on commit drop;
  create temporary table legacy_session_map(old_id text primary key, session_id uuid, assignment_id uuid) on commit drop;

  for v_item in select * from jsonb_array_elements(p_backup -> 'students')
  loop
    v_group_id := nullif(p_mapping -> 'classGroups' ->> (v_item ->> 'section'), '')::uuid;
    if v_group_id is null or not public.has_class_group(v_group_id) then
      v_errors := v_errors || jsonb_build_array(jsonb_build_object('type', 'student', 'id', v_item ->> 'id', 'message', 'Section mapping is missing or unauthorized'));
      continue;
    end if;
    select academic_session_id into v_academic_session_id from public.class_groups where id = v_group_id;
    insert into public.students(academic_session_id, roll_number, name, admission_type, active)
    values(v_academic_session_id, coalesce(nullif(trim(v_item ->> 'roll'), ''), v_item ->> 'id'), coalesce(nullif(trim(v_item ->> 'name'), ''), 'Unknown student'), nullif(trim(v_item ->> 'admissionType'), ''), coalesce((v_item ->> 'active')::boolean, true))
    on conflict(academic_session_id, roll_number) do update set name = excluded.name, admission_type = excluded.admission_type, active = excluded.active, updated_at = timezone('utc', now())
    returning id into v_student_id;
    insert into public.enrollments(student_id, class_group_id, serial_number, active, imported_by)
    values(v_student_id, v_group_id, nullif(v_item ->> 'serial', '')::integer, coalesce((v_item ->> 'active')::boolean, true), v_profile_id)
    on conflict(student_id, class_group_id) do update set serial_number = coalesce(excluded.serial_number, public.enrollments.serial_number), active = excluded.active, imported_by = v_profile_id, updated_at = timezone('utc', now())
    returning id into v_enrollment_id;
    insert into legacy_student_map values(v_item ->> 'id', v_enrollment_id, v_student_id) on conflict(old_id) do update set enrollment_id = excluded.enrollment_id, student_id = excluded.student_id;
    v_students := v_students + 1;
  end loop;

  for v_item in select * from jsonb_array_elements(p_backup -> 'sessions')
  loop
    v_key := (v_item ->> 'subjectCode') || '|' || (v_item ->> 'section');
    v_assignment_id := nullif(p_mapping -> 'assignments' ->> v_key, '')::uuid;
    if v_assignment_id is null or not public.has_assignment(v_assignment_id) then
      v_errors := v_errors || jsonb_build_array(jsonb_build_object('type', 'session', 'id', v_item ->> 'id', 'message', 'Assignment mapping is missing or unauthorized'));
      continue;
    end if;
    insert into public.attendance_sessions(faculty_assignment_id, attendance_date, period, lecture_number, start_time, end_time, topic, session_status, created_by, last_modified_by)
    values(v_assignment_id, (v_item ->> 'date')::date, coalesce(trim(v_item ->> 'period'), ''), nullif(trim(v_item ->> 'lecture'), ''), nullif(v_item ->> 'start', '')::time, nullif(v_item ->> 'end', '')::time, nullif(trim(v_item ->> 'topic'), ''), case when v_item ->> 'status' = 'draft' then 'draft'::public.attendance_session_status else 'final'::public.attendance_session_status end, v_profile_id, v_profile_id)
    on conflict(faculty_assignment_id, attendance_date, period) do update set lecture_number = excluded.lecture_number, start_time = excluded.start_time, end_time = excluded.end_time, topic = excluded.topic, last_modified_by = v_profile_id, updated_at = timezone('utc', now())
    returning id into v_session_id;
    insert into legacy_session_map values(v_item ->> 'id', v_session_id, v_assignment_id) on conflict(old_id) do update set session_id = excluded.session_id, assignment_id = excluded.assignment_id;
    v_sessions := v_sessions + 1;
  end loop;

  for v_item in select * from jsonb_array_elements(p_backup -> 'records')
  loop
    select session_id into v_session_id from legacy_session_map where old_id = v_item ->> 'sessionId';
    select enrollment_id into v_enrollment_id from legacy_student_map where old_id = v_item ->> 'studentId';
    if v_session_id is null or v_enrollment_id is null or (v_item ->> 'status') not in ('P', 'A', 'PC') then
      v_errors := v_errors || jsonb_build_array(jsonb_build_object('type', 'record', 'sessionId', v_item ->> 'sessionId', 'studentId', v_item ->> 'studentId', 'message', 'Record could not be mapped or has an invalid status'));
      continue;
    end if;
    insert into public.attendance_records(attendance_session_id, enrollment_id, attendance_status, remarks)
    values(v_session_id, v_enrollment_id, (v_item ->> 'status')::public.attendance_status, nullif(trim(v_item ->> 'remarks'), ''))
    on conflict(attendance_session_id, enrollment_id) do update set attendance_status = excluded.attendance_status, remarks = excluded.remarks, updated_at = timezone('utc', now());
    v_records := v_records + 1;
  end loop;

  if jsonb_typeof(p_backup -> 'followups') = 'array' then
    for v_item in select * from jsonb_array_elements(p_backup -> 'followups')
    loop
      select student_id into v_student_id from legacy_student_map where old_id = v_item ->> 'studentId';
      v_key := (v_item ->> 'subjectCode') || '|' || (v_item ->> 'section');
      v_assignment_id := nullif(p_mapping -> 'assignments' ->> v_key, '')::uuid;
      if v_student_id is null or v_assignment_id is null then continue; end if;
      insert into public.followups(student_id, faculty_assignment_id, followup_status, remarks, contacted_at, created_by)
      values(v_student_id, v_assignment_id,
        case when v_item ->> 'status' in ('Pending', 'Student Contacted', 'Parent Contacted', 'Mentor Informed', 'HOD Informed', 'Resolved') then (v_item ->> 'status')::public.followup_status else 'Pending'::public.followup_status end,
        nullif(trim(v_item ->> 'remarks'), ''), nullif(v_item ->> 'contactedAt', '')::timestamptz, v_profile_id)
      on conflict(student_id, faculty_assignment_id) do update set followup_status = excluded.followup_status, remarks = excluded.remarks, contacted_at = excluded.contacted_at, updated_at = timezone('utc', now());
      v_followups := v_followups + 1;
    end loop;
  end if;
  insert into public.imports(faculty_id, file_name, import_type, total_rows, added_rows, updated_rows, skipped_rows, error_details)
  values(v_profile_id, 'Legacy JSON backup', 'legacy_migration', jsonb_array_length(p_backup -> 'students') + jsonb_array_length(p_backup -> 'sessions') + jsonb_array_length(p_backup -> 'records'), v_students + v_sessions + v_records + v_followups, 0, jsonb_array_length(v_errors), v_errors);
  insert into public.audit_logs(user_id, action, entity_type, new_values)
  values(v_profile_id, 'LEGACY_MIGRATION_COMPLETED', 'migration', jsonb_build_object('students', v_students, 'sessions', v_sessions, 'records', v_records, 'followups', v_followups, 'errors', jsonb_array_length(v_errors)));
  return jsonb_build_object('students', v_students, 'sessions', v_sessions, 'records', v_records, 'followups', v_followups, 'errors', v_errors);
end;
$$;

alter table public.profiles enable row level security;
alter table public.academic_sessions enable row level security;
alter table public.class_groups enable row level security;
alter table public.subjects enable row level security;
alter table public.faculty_assignments enable row level security;
alter table public.students enable row level security;
alter table public.enrollments enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.followups enable row level security;
alter table public.imports enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_settings enable row level security;

create policy profiles_select on public.profiles for select to authenticated using (auth_user_id = auth.uid() or public.is_super_admin());
create policy profiles_update on public.profiles for update to authenticated using (auth_user_id = auth.uid() or public.is_super_admin()) with check (auth_user_id = auth.uid() or public.is_super_admin());

create policy academic_sessions_select on public.academic_sessions for select to authenticated using (public.is_active_user());
create policy academic_sessions_admin_all on public.academic_sessions for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy class_groups_select on public.class_groups for select to authenticated using (public.is_super_admin() or public.has_class_group(id));
create policy class_groups_admin_all on public.class_groups for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy subjects_select on public.subjects for select to authenticated using (public.is_active_user());
create policy subjects_admin_all on public.subjects for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy assignments_select on public.faculty_assignments for select to authenticated using (public.is_super_admin() or faculty_id = public.current_profile_id());
create policy assignments_admin_all on public.faculty_assignments for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy students_select on public.students for select to authenticated using (
  public.is_super_admin() or exists (
    select 1 from public.enrollments e join public.faculty_assignments fa on fa.class_group_id = e.class_group_id
    where e.student_id = students.id and fa.faculty_id = public.current_profile_id() and fa.is_active
  )
);
create policy students_admin_all on public.students for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy enrollments_select on public.enrollments for select to authenticated using (public.is_super_admin() or public.has_class_group(class_group_id));
create policy enrollments_admin_all on public.enrollments for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy attendance_sessions_select on public.attendance_sessions for select to authenticated using (public.has_assignment(faculty_assignment_id));
create policy attendance_records_select on public.attendance_records for select to authenticated using (
  exists (select 1 from public.attendance_sessions s where s.id = attendance_session_id and public.has_assignment(s.faculty_assignment_id))
);
create policy followups_select on public.followups for select to authenticated using (public.has_assignment(faculty_assignment_id));
create policy followups_write on public.followups for all to authenticated using (public.has_assignment(faculty_assignment_id)) with check (public.has_assignment(faculty_assignment_id));
create policy imports_select on public.imports for select to authenticated using (public.is_super_admin() or faculty_id = public.current_profile_id());
create policy audit_logs_admin_select on public.audit_logs for select to authenticated using (public.is_super_admin());
create policy app_settings_select on public.app_settings for select to authenticated using (public.is_active_user());
create policy app_settings_admin_all on public.app_settings for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update(full_name, phone, department, onboarding_completed_at) on public.profiles to authenticated;
grant select on public.academic_sessions, public.class_groups, public.subjects, public.faculty_assignments, public.students,
  public.enrollments, public.attendance_sessions, public.attendance_records, public.followups, public.imports, public.audit_logs,
  public.app_settings, public.attendance_summary to authenticated;
grant insert, update, delete on public.academic_sessions, public.class_groups, public.subjects, public.faculty_assignments to authenticated;
grant insert, update on public.followups to authenticated;
grant execute on function public.save_attendance_session(jsonb, jsonb) to authenticated;
grant execute on function public.import_students(uuid, text, jsonb) to authenticated;
grant execute on function public.approve_faculty(uuid, text) to authenticated;
grant execute on function public.delete_attendance_session(uuid) to authenticated;
grant execute on function public.update_student_profile(uuid, jsonb) to authenticated;
grant execute on function public.set_enrollment_active(uuid, boolean) to authenticated;
grant execute on function public.import_legacy_backup(jsonb, jsonb) to authenticated;
grant execute on function public.create_audit_log(text, text, uuid, jsonb, jsonb) to authenticated;
