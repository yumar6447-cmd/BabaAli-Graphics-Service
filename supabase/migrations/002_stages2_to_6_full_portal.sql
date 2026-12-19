-- ============================================================================
-- BabaAli Graphics Service Classes - Stages 2 to 6 Full Schema, RLS & Storage
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Site Settings CMS Extensions & Custom Pages
-- ----------------------------------------------------------------------------
alter table public.site_settings
  add column if not exists hero_title text not null default 'BabaAli Graphics Service Classes',
  add column if not exists hero_subtitle text not null default 'Hands-on creative print, branding, packaging & digital production training.',
  add column if not exists contact_hours text not null default 'Monday – Saturday: 9:00 AM – 5:00 PM [SAMPLE]',
  add column if not exists nav_links jsonb not null default '[
    {"label": "10 Classes", "href": "/#classes"},
    {"label": "FAQ", "href": "/faq"},
    {"label": "Contact", "href": "/contact"},
    {"label": "Privacy", "href": "/privacy"}
  ]'::jsonb;

create table if not exists public.cms_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text not null default '',
  body text not null default '',
  hero_image_url text,
  is_published boolean not null default true,
  sort_order int not null default 1,
  updated_at timestamptz not null default now()
);

drop trigger if exists cms_pages_updated_at on public.cms_pages;
create trigger cms_pages_updated_at
  before update on public.cms_pages
  for each row execute function public.handle_updated_at();

alter table public.cms_pages enable row level security;

drop policy if exists "Public can read published cms pages or admin all" on public.cms_pages;
create policy "Public can read published cms pages or admin all"
  on public.cms_pages for select
  using (is_published = true or public.is_admin());

drop policy if exists "Only admin can manage cms pages" on public.cms_pages;
create policy "Only admin can manage cms pages"
  on public.cms_pages for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 2. Sections, Enrollments, Lessons, Engage & Attendance (Stage 2)
-- ----------------------------------------------------------------------------
create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  name text not null,
  schedule_text text not null,
  room_or_mode text not null default 'Studio Workshop [SAMPLE]',
  trainer_id uuid references public.profiles(id) on delete set null,
  start_date date,
  end_date date,
  capacity int not null default 25,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists sections_updated_at on public.sections;
create trigger sections_updated_at
  before update on public.sections
  for each row execute function public.handle_updated_at();

alter table public.sections enable row level security;

drop policy if exists "View published sections or staff all" on public.sections;
create policy "View published sections or staff all"
  on public.sections for select
  using (is_published = true or public.is_admin() or public.is_trainer_for_course(course_id));

drop policy if exists "Admin or assigned trainer manage sections" on public.sections;
create policy "Admin or assigned trainer manage sections"
  on public.sections for all
  using (public.is_admin() or public.is_trainer_for_course(course_id))
  with check (public.is_admin() or public.is_trainer_for_course(course_id));

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'completed', 'dropped')),
  progress_percent int not null default 0 check (progress_percent >= 0 and progress_percent <= 100),
  enrolled_at timestamptz not null default now(),
  unique (student_id, course_id)
);

alter table public.enrollments enable row level security;

drop policy if exists "Students see own enrollments, staff see course enrollments" on public.enrollments;
create policy "Students see own enrollments, staff see course enrollments"
  on public.enrollments for select
  using (
    auth.uid() = student_id
    or public.is_admin()
    or public.is_trainer_for_course(course_id)
  );

drop policy if exists "Students can enroll themselves or admin all" on public.enrollments;
create policy "Students can enroll themselves or admin all"
  on public.enrollments for insert
  with check (
    (auth.uid() = student_id and progress_percent = 0 and status = 'active')
    or public.is_admin()
  );

drop policy if exists "Admin or trainer can update enrollments" on public.enrollments;
create policy "Admin or trainer can update enrollments"
  on public.enrollments for update
  using (public.is_admin() or public.is_trainer_for_course(course_id))
  with check (public.is_admin() or public.is_trainer_for_course(course_id));

drop policy if exists "Only admin can delete enrollments" on public.enrollments;
create policy "Only admin can delete enrollments"
  on public.enrollments for delete
  using (public.is_admin());

create or replace function public.is_enrolled_in_course(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.enrollments
    where student_id = auth.uid()
      and course_id = target_course_id
      and status in ('active', 'completed')
  );
$$;

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  sort_order int not null default 1,
  title text not null,
  content_markdown text not null default '',
  video_url text,
  image_url text,
  attachment_url text,
  attachment_name text,
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists lessons_updated_at on public.lessons;
create trigger lessons_updated_at
  before update on public.lessons
  for each row execute function public.handle_updated_at();

alter table public.lessons enable row level security;

drop policy if exists "Enrolled students or staff can view lessons" on public.lessons;
create policy "Enrolled students or staff can view lessons"
  on public.lessons for select
  using (
    (is_published = true and public.is_enrolled_in_course(course_id))
    or public.is_admin()
    or public.is_trainer_for_course(course_id)
  );

drop policy if exists "Admin or assigned trainer manage lessons" on public.lessons;
create policy "Admin or assigned trainer manage lessons"
  on public.lessons for all
  using (public.is_admin() or public.is_trainer_for_course(course_id))
  with check (public.is_admin() or public.is_trainer_for_course(course_id));

create table if not exists public.engage_posts (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  post_type text not null default 'discussion' check (post_type in ('discussion', 'question', 'announcement')),
  title text not null,
  body text not null,
  is_pinned boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.engage_posts enable row level security;

drop policy if exists "Enrolled students and staff view engage posts" on public.engage_posts;
create policy "Enrolled students and staff view engage posts"
  on public.engage_posts for select
  using (
    (is_published = true and public.is_enrolled_in_course(course_id))
    or public.is_admin()
    or public.is_trainer_for_course(course_id)
  );

drop policy if exists "Enrolled students post discussions, staff post all" on public.engage_posts;
create policy "Enrolled students post discussions, staff post all"
  on public.engage_posts for insert
  with check (
    (
      auth.uid() = author_id
      and post_type in ('discussion', 'question')
      and public.is_enrolled_in_course(course_id)
    )
    or public.is_admin()
    or public.is_trainer_for_course(course_id)
  );

drop policy if exists "Author or staff manage engage posts" on public.engage_posts;
create policy "Author or staff manage engage posts"
  on public.engage_posts for delete
  using (
    auth.uid() = author_id
    or public.is_admin()
    or public.is_trainer_for_course(course_id)
  );

create table if not exists public.engage_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.engage_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.engage_replies enable row level security;

drop policy if exists "View replies for accessible posts" on public.engage_replies;
create policy "View replies for accessible posts"
  on public.engage_replies for select
  using (
    exists (
      select 1 from public.engage_posts p
      where p.id = post_id
        and (
          (p.is_published = true and public.is_enrolled_in_course(p.course_id))
          or public.is_admin()
          or public.is_trainer_for_course(p.course_id)
        )
    )
  );

drop policy if exists "Insert replies for accessible posts" on public.engage_replies;
create policy "Insert replies for accessible posts"
  on public.engage_replies for insert
  with check (
    auth.uid() = author_id
    and exists (
      select 1 from public.engage_posts p
      where p.id = post_id
        and (
          public.is_enrolled_in_course(p.course_id)
          or public.is_admin()
          or public.is_trainer_for_course(p.course_id)
        )
    )
  );

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  student_id uuid not null references public.profiles(id) on delete cascade,
  session_date date not null,
  status text not null check (status in ('present', 'late', 'absent', 'excused')),
  notes text not null default '',
  marked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (course_id, student_id, session_date)
);

alter table public.attendance_records enable row level security;

drop policy if exists "Students view own attendance, staff view course" on public.attendance_records;
create policy "Students view own attendance, staff view course"
  on public.attendance_records for select
  using (
    auth.uid() = student_id
    or public.is_admin()
    or public.is_trainer_for_course(course_id)
  );

drop policy if exists "Admin or trainer manage attendance" on public.attendance_records;
create policy "Admin or trainer manage attendance"
  on public.attendance_records for all
  using (public.is_admin() or public.is_trainer_for_course(course_id))
  with check (public.is_admin() or public.is_trainer_for_course(course_id));

-- ----------------------------------------------------------------------------
-- 3. Class Activities, Class Assessments & Assignments (Stage 3)
-- ----------------------------------------------------------------------------
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  title text not null,
  instructions text not null default '',
  attachment_url text,
  attachment_name text,
  due_date timestamptz,
  max_marks int not null default 100 check (max_marks > 0),
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists activities_updated_at on public.activities;
create trigger activities_updated_at
  before update on public.activities
  for each row execute function public.handle_updated_at();

alter table public.activities enable row level security;

drop policy if exists "View published activities or staff" on public.activities;
create policy "View published activities or staff"
  on public.activities for select
  using (is_published = true or public.is_admin() or public.is_trainer_for_course(course_id));

drop policy if exists "Admin or trainer manage activities" on public.activities;
create policy "Admin or trainer manage activities"
  on public.activities for all
  using (public.is_admin() or public.is_trainer_for_course(course_id))
  with check (public.is_admin() or public.is_trainer_for_course(course_id));

create table if not exists public.activity_submissions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  photo_url text not null,
  notes text not null default '',
  marks numeric(5,2),
  feedback text not null default '',
  status text not null default 'submitted' check (status in ('submitted', 'graded', 'resubmit')),
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  submitted_at timestamptz not null default now(),
  unique (activity_id, student_id)
);

-- Prevent students from modifying marks, feedback, or graded status
create or replace function public.protect_submission_grading()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.marks := null;
      new.feedback := '';
      new.status := 'submitted';
      new.graded_by := null;
      new.graded_at := null;
    elsif tg_op = 'UPDATE' then
      -- Only allow grade changes if caller is trainer for the course
      if new.student_id = auth.uid() then
        if new.marks is distinct from old.marks
          or new.feedback is distinct from old.feedback
          or new.graded_by is distinct from old.graded_by
          or new.graded_at is distinct from old.graded_at
          or (new.status is distinct from old.status and new.status = 'graded') then
          raise exception 'Students cannot modify marks or grading fields';
        end if;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists activity_sub_protect_grades on public.activity_submissions;
create trigger activity_sub_protect_grades
  before insert or update on public.activity_submissions
  for each row execute function public.protect_submission_grading();

alter table public.activity_submissions enable row level security;

drop policy if exists "Students view own activity submissions, staff view course" on public.activity_submissions;
create policy "Students view own activity submissions, staff view course"
  on public.activity_submissions for select
  using (
    auth.uid() = student_id
    or public.is_admin()
    or exists (
      select 1 from public.activities a
      where a.id = activity_id and public.is_trainer_for_course(a.course_id)
    )
  );

drop policy if exists "Students submit own activity photos" on public.activity_submissions;
create policy "Students submit own activity photos"
  on public.activity_submissions for insert
  with check (auth.uid() = student_id);

drop policy if exists "Students update own or staff grade activity submissions" on public.activity_submissions;
create policy "Students update own or staff grade activity submissions"
  on public.activity_submissions for update
  using (
    auth.uid() = student_id
    or public.is_admin()
    or exists (
      select 1 from public.activities a
      where a.id = activity_id and public.is_trainer_for_course(a.course_id)
    )
  );

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  title text not null,
  instructions text not null default '',
  attachment_url text,
  attachment_name text,
  due_date timestamptz,
  max_marks int not null default 100 check (max_marks > 0),
  time_limit_minutes int not null default 30,
  questions jsonb not null default '[]'::jsonb,
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists assessments_updated_at on public.assessments;
create trigger assessments_updated_at
  before update on public.assessments
  for each row execute function public.handle_updated_at();

alter table public.assessments enable row level security;

drop policy if exists "View published assessments or staff" on public.assessments;
create policy "View published assessments or staff"
  on public.assessments for select
  using (is_published = true or public.is_admin() or public.is_trainer_for_course(course_id));

drop policy if exists "Admin or trainer manage assessments" on public.assessments;
create policy "Admin or trainer manage assessments"
  on public.assessments for all
  using (public.is_admin() or public.is_trainer_for_course(course_id))
  with check (public.is_admin() or public.is_trainer_for_course(course_id));

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score numeric(5,2) not null default 0,
  max_score numeric(5,2) not null default 100,
  feedback text not null default '',
  status text not null default 'graded' check (status in ('submitted', 'graded')),
  submitted_at timestamptz not null default now(),
  unique (assessment_id, student_id)
);

alter table public.assessment_attempts enable row level security;

drop policy if exists "Students view own attempts, staff view course" on public.assessment_attempts;
create policy "Students view own attempts, staff view course"
  on public.assessment_attempts for select
  using (
    auth.uid() = student_id
    or public.is_admin()
    or exists (
      select 1 from public.assessments a
      where a.id = assessment_id and public.is_trainer_for_course(a.course_id)
    )
  );

drop policy if exists "Staff can grade assessment attempts" on public.assessment_attempts;
create policy "Staff can grade assessment attempts"
  on public.assessment_attempts for update
  using (
    public.is_admin()
    or exists (
      select 1 from public.assessments a
      where a.id = assessment_id and public.is_trainer_for_course(a.course_id)
    )
  );

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  title text not null,
  instructions text not null default '',
  attachment_url text,
  attachment_name text,
  due_date timestamptz,
  max_marks int not null default 100 check (max_marks > 0),
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists assignments_updated_at on public.assignments;
create trigger assignments_updated_at
  before update on public.assignments
  for each row execute function public.handle_updated_at();

alter table public.assignments enable row level security;

drop policy if exists "View published assignments or staff" on public.assignments;
create policy "View published assignments or staff"
  on public.assignments for select
  using (is_published = true or public.is_admin() or public.is_trainer_for_course(course_id));

drop policy if exists "Admin or trainer manage assignments" on public.assignments;
create policy "Admin or trainer manage assignments"
  on public.assignments for all
  using (public.is_admin() or public.is_trainer_for_course(course_id))
  with check (public.is_admin() or public.is_trainer_for_course(course_id));

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  file_url text not null,
  file_name text not null,
  notes text not null default '',
  marks numeric(5,2),
  feedback text not null default '',
  status text not null default 'submitted' check (status in ('submitted', 'graded', 'resubmit')),
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  submitted_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

drop trigger if exists assignment_sub_protect_grades on public.assignment_submissions;
create trigger assignment_sub_protect_grades
  before insert or update on public.assignment_submissions
  for each row execute function public.protect_submission_grading();

alter table public.assignment_submissions enable row level security;

drop policy if exists "Students view own assignment submissions, staff view course" on public.assignment_submissions;
create policy "Students view own assignment submissions, staff view course"
  on public.assignment_submissions for select
  using (
    auth.uid() = student_id
    or public.is_admin()
    or exists (
      select 1 from public.assignments a
      where a.id = assignment_id and public.is_trainer_for_course(a.course_id)
    )
  );

drop policy if exists "Students submit own assignments" on public.assignment_submissions;
create policy "Students submit own assignments"
  on public.assignment_submissions for insert
  with check (auth.uid() = student_id);

drop policy if exists "Students update own or staff grade assignment submissions" on public.assignment_submissions;
create policy "Students update own or staff grade assignment submissions"
  on public.assignment_submissions for update
  using (
    auth.uid() = student_id
    or public.is_admin()
    or exists (
      select 1 from public.assignments a
      where a.id = assignment_id and public.is_trainer_for_course(a.course_id)
    )
  );

-- ----------------------------------------------------------------------------
-- 4. Events, Announcements, Notifications & Messages
-- ----------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  title text not null,
  description text not null default '',
  event_type text not null default 'class' check (event_type in ('class', 'deadline', 'workshop', 'exam', 'general')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text not null default 'BabaAli Training Center [SAMPLE]',
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

drop policy if exists "View published events or staff" on public.events;
create policy "View published events or staff"
  on public.events for select
  using (is_published = true or public.is_admin() or (course_id is not null and public.is_trainer_for_course(course_id)));

drop policy if exists "Admin or trainer manage events" on public.events;
create policy "Admin or trainer manage events"
  on public.events for all
  using (public.is_admin() or (course_id is not null and public.is_trainer_for_course(course_id)))
  with check (public.is_admin() or (course_id is not null and public.is_trainer_for_course(course_id)));

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  body text not null,
  is_pinned boolean not null default false,
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

drop policy if exists "View published announcements or staff" on public.announcements;
create policy "View published announcements or staff"
  on public.announcements for select
  using (is_published = true or public.is_admin() or (course_id is not null and public.is_trainer_for_course(course_id)));

drop policy if exists "Admin or trainer manage announcements" on public.announcements;
create policy "Admin or trainer manage announcements"
  on public.announcements for all
  using (public.is_admin() or (course_id is not null and public.is_trainer_for_course(course_id)))
  with check (public.is_admin() or (course_id is not null and public.is_trainer_for_course(course_id)));

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  link text not null default '/portal',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read"
  on public.notifications for update
  using (auth.uid() = user_id);

drop policy if exists "Admin or staff create notifications" on public.notifications;
create policy "Admin or staff create notifications"
  on public.notifications for insert
  with check (public.is_admin() or public.current_user_role() = 'trainer');

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  subject text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

drop policy if exists "Users view own sent or received messages" on public.messages;
create policy "Users view own sent or received messages"
  on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id or public.is_admin());

drop policy if exists "Users send messages as themselves" on public.messages;
create policy "Users send messages as themselves"
  on public.messages for insert
  with check (auth.uid() = sender_id);

drop policy if exists "Recipient marks message read" on public.messages;
create policy "Recipient marks message read"
  on public.messages for update
  using (auth.uid() = recipient_id or public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. Certificates & Achievements (Stage 4)
-- ----------------------------------------------------------------------------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_number text unique not null,
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  file_url text not null,
  file_type text not null check (file_type in ('pdf', 'image')),
  file_name text not null,
  issued_at timestamptz not null default now(),
  issued_by uuid references public.profiles(id) on delete set null,
  notes text not null default '',
  is_revoked boolean not null default false
);

alter table public.certificates enable row level security;

drop policy if exists "Students view own certificates or admin all" on public.certificates;
create policy "Students view own certificates or admin all"
  on public.certificates for select
  using (auth.uid() = student_id or public.is_admin());

drop policy if exists "Only admin manages certificates" on public.certificates;
create policy "Only admin manages certificates"
  on public.certificates for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  badge_key text not null,
  title text not null,
  description text not null default '',
  awarded_at timestamptz not null default now(),
  unique (student_id, badge_key)
);

alter table public.achievements enable row level security;

drop policy if exists "Students view own achievements or staff" on public.achievements;
create policy "Students view own achievements or staff"
  on public.achievements for select
  using (auth.uid() = student_id or public.is_admin() or public.current_user_role() = 'trainer');

drop policy if exists "Admin or trainer award achievements" on public.achievements;
create policy "Admin or trainer award achievements"
  on public.achievements for insert
  with check (public.is_admin() or public.current_user_role() = 'trainer');

-- ----------------------------------------------------------------------------
-- 6. Payments - Paystack Test Mode (Stage 5)
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  reference text unique not null,
  receipt_number text unique,
  amount_ngn int not null check (amount_ngn > 0),
  currency text not null default 'NGN',
  status text not null default 'pending' check (status in ('pending', 'success', 'failed')),
  channel text,
  paid_at timestamptz,
  gateway_response jsonb,
  created_at timestamptz not null default now()
);

alter table public.payments enable row level security;

drop policy if exists "Students view own payments or admin all" on public.payments;
create policy "Students view own payments or admin all"
  on public.payments for select
  using (auth.uid() = student_id or public.is_admin());

-- Payment inserts/updates happen strictly via server routes using service_role after Paystack verification.

-- ----------------------------------------------------------------------------
-- 7. Supabase Storage Buckets & Policies
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('site-assets', 'site-assets', true),
  ('course-materials', 'course-materials', false),
  ('submissions', 'submissions', false),
  ('certificates', 'certificates', false)
on conflict (id) do nothing;

-- Public read on avatars and site-assets
drop policy if exists "Public read avatars and site-assets" on storage.objects;
create policy "Public read avatars and site-assets"
  on storage.objects for select
  using (bucket_id in ('avatars', 'site-assets'));

drop policy if exists "Authenticated upload own avatar" on storage.objects;
create policy "Authenticated upload own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admin manages site-assets" on storage.objects;
create policy "Admin manages site-assets"
  on storage.objects for all
  using (bucket_id = 'site-assets' and public.is_admin())
  with check (bucket_id = 'site-assets' and public.is_admin());

-- Private buckets: authenticated users can only upload to their own folder in submissions;
-- signed URLs are generated server-side after checking enrollment/ownership/role.
drop policy if exists "Students upload own submission files" on storage.objects;
create policy "Students upload own submission files"
  on storage.objects for insert
  with check (
    bucket_id = 'submissions'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ----------------------------------------------------------------------------
-- 8. Seed Sample Sections, Lessons, Announcements, Events & Classwork [SAMPLE]
-- ----------------------------------------------------------------------------
insert into public.sections (course_id, name, schedule_text, room_or_mode, start_date, end_date)
select id, '[SAMPLE] Batch A · Morning', 'Mon & Wed · 9:00 AM – 12:00 PM', 'Main Print Lab [SAMPLE]', current_date, current_date + 42
from public.courses
where sort_order <= 5
on conflict do nothing;

insert into public.sections (course_id, name, schedule_text, room_or_mode, start_date, end_date)
select id, '[SAMPLE] Batch B · Afternoon', 'Tue & Thu · 1:00 PM – 4:00 PM', 'Design & Finishing Room [SAMPLE]', current_date, current_date + 42
from public.courses
where sort_order > 5
on conflict do nothing;

insert into public.lessons (course_id, sort_order, title, content_markdown, is_published)
select id, 1, '[SAMPLE] Tools, Materials & Safety Setup',
  E'Welcome to ' || title || E'!\n\n[SAMPLE LESSON NOTES]\n- Inspect tools and studio safety gear before production.\n- Review measurement tolerances and material grain/finish.\n- Complete the starter activity and quiz to unlock your skill badge.',
  true
from public.courses
on conflict do nothing;

insert into public.announcements (course_id, title, body, is_pinned, is_published)
values (
  null,
  '[SAMPLE] Welcome to BabaAli Graphics Service Classes Portal',
  'All 10 classes are open for enrollment! Check your Sections timetable, complete practical photo activities, and contact 09121638807 or 09131905488 if you need help.',
  true,
  true
)
on conflict do nothing;

insert into public.events (title, description, event_type, starts_at, ends_at, location, is_published)
values (
  '[SAMPLE] Student Orientation & Studio Tour',
  'Introduction to studio safety, materials handling, and portal usage across all 10 BabaAli classes.',
  'workshop',
  now() + interval '3 days',
  now() + interval '3 days 2 hours',
  'BabaAli Main Training Studio [SAMPLE]',
  true
)
on conflict do nothing;
