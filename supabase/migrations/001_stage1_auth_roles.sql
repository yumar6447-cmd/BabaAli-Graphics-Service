-- ============================================================================
-- BabaAli Graphics Service Classes - Stage 1 Schema & RLS Policies
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Profiles & Role Security
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'student' check (role in ('admin', 'trainer', 'student')),
  student_code text unique,
  phone text not null default '',
  address text not null default '',
  avatar_url text,
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  notification_prefs jsonb not null default '{"email": true, "announcements": true, "deadlines": true}'::jsonb,
  privacy_accepted_at timestamptz,
  privacy_version text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

-- Prevent any non-admin from escalating role or altering protected columns
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() is null when executed via service_role / SQL migrations
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Students and trainers cannot change their role';
    end if;
    if new.student_code is distinct from old.student_code then
      raise exception 'Student code cannot be modified directly';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Account status cannot be modified directly';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Email must be changed through auth verification';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_columns();

-- Always create new public signups as 'student'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  generated_code text;
begin
  generated_code := 'BGSC-' || to_char(now(), 'YYYY') || '-' || upper(substring(replace(new.id::text, '-', ''), 1, 6));
  insert into public.profiles (id, email, full_name, role, student_code)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'student',
    generated_code
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile or admin can view all" on public.profiles;
create policy "Users can view own profile or admin can view all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- ----------------------------------------------------------------------------
-- 2. Courses (10 Classes) & Trainer Assignments
-- ----------------------------------------------------------------------------
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  sort_order int not null,
  title text not null,
  icon_key text not null,
  short_description text not null,
  sample_fee_ngn int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists courses_updated_at on public.courses;
create trigger courses_updated_at
  before update on public.courses
  for each row
  execute function public.handle_updated_at();

alter table public.courses enable row level security;

drop policy if exists "Anyone can view published courses or admin all" on public.courses;
create policy "Anyone can view published courses or admin all"
  on public.courses for select
  using (is_published = true or public.is_admin());

drop policy if exists "Only admin can manage courses" on public.courses;
create policy "Only admin can manage courses"
  on public.courses for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.trainer_courses (
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (trainer_id, course_id)
);

alter table public.trainer_courses enable row level security;

drop policy if exists "Trainers can view own assignments or admin all" on public.trainer_courses;
create policy "Trainers can view own assignments or admin all"
  on public.trainer_courses for select
  using (auth.uid() = trainer_id or public.is_admin());

drop policy if exists "Only admin can manage trainer course assignments" on public.trainer_courses;
create policy "Only admin can manage trainer course assignments"
  on public.trainer_courses for all
  using (public.is_admin())
  with check (public.is_admin());

-- Helper function for trainer course scoping (used across Stage 2-4 policies)
create or replace function public.is_trainer_for_course(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.trainer_courses tc on tc.trainer_id = p.id
    where p.id = auth.uid()
      and p.role = 'trainer'
      and p.is_active = true
      and tc.course_id = target_course_id
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. Login Activity (Immutable to Students/Trainers)
-- ----------------------------------------------------------------------------
create table if not exists public.login_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  logged_in_at timestamptz not null default now(),
  device_label text not null default 'Unknown Device',
  browser text not null default '',
  os text not null default '',
  ip_hint text not null default ''
);

create index if not exists idx_login_activity_user_time
  on public.login_activity (user_id, logged_in_at desc);

alter table public.login_activity enable row level security;

drop policy if exists "Users can view own login activity or admin all" on public.login_activity;
create policy "Users can view own login activity or admin all"
  on public.login_activity for select
  using (auth.uid() = user_id or public.is_admin());

-- No INSERT/UPDATE/DELETE policies for authenticated users; writes go through server service_role.

-- ----------------------------------------------------------------------------
-- 4. Site Settings & Admin Activity Log
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  portal_name text not null default 'BabaAli Graphics Service Classes',
  tagline text not null default 'Hands-on creative print, branding & digital production training.',
  phones jsonb not null default '["09121638807", "09131905488"]'::jsonb,
  email text not null default 'Babaaligraphicsservice@gmail.com',
  whatsapp_number text not null default '2349121638807',
  primary_blue text not null default '#1D4ED8',
  primary_red text not null default '#DC2626',
  logo_url text,
  privacy_version text not null default '2026.1',
  privacy_policy_text text not null default E'BabaAli Graphics Service Classes Privacy & Training Policy [SAMPLE]\n\n1. Student Data Privacy: Your contact details, submitted practical photos, assignments, attendance records, and certificates are visible only to you, authorized trainers for your enrolled classes, and portal administrators.\n2. Academic Integrity: All practical work photos and assignments must be your own work.\n3. Payments & Receipts: Course fee payments are verified securely via Paystack. Never share your password with anyone.\n4. Certificate Verification: Public verification links display only your certificate number, course name, completion date, and recipient status.',
  faqs jsonb not null default '[
    {"q": "[SAMPLE] How do I enroll in a BabaAli Graphics Service Class?", "a": "Create a free student account, accept the Privacy & Policies notice, browse the 10 training classes, and enroll in an open section or complete your sample fee payment."},
    {"q": "[SAMPLE] Can I take more than one class at a time?", "a": "Yes. You can enroll in multiple classes such as Paper Bags, Graphics Design, and Screen Printing based on section timetables."},
    {"q": "[SAMPLE] How are certificates issued and verified?", "a": "Once you complete your practical activities, assessments, and assignments, an administrator issues your PDF or image certificate with a unique number and QR code for instant public verification."},
    {"q": "[SAMPLE] What devices work best with this portal?", "a": "The portal is mobile-first and optimized for low-end smartphones and slow networks, with dark mode and downloadable timetables."}
  ]'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at
  before update on public.site_settings
  for each row
  execute function public.handle_updated_at();

alter table public.site_settings enable row level security;

drop policy if exists "Anyone can read site settings" on public.site_settings;
create policy "Anyone can read site settings"
  on public.site_settings for select
  using (true);

drop policy if exists "Only admin can modify site settings" on public.site_settings;
create policy "Only admin can modify site settings"
  on public.site_settings for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.admin_activity_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_activity_log enable row level security;

drop policy if exists "Only admin can view admin activity log" on public.admin_activity_log;
create policy "Only admin can view admin activity log"
  on public.admin_activity_log for select
  using (public.is_admin());

drop policy if exists "Only admin can insert admin activity log" on public.admin_activity_log;
create policy "Only admin can insert admin activity log"
  on public.admin_activity_log for insert
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. Seed Default Site Settings & The 10 Training Classes [SAMPLE]
-- ----------------------------------------------------------------------------
insert into public.site_settings (id)
values (1)
on conflict (id) do nothing;

insert into public.courses (slug, sort_order, title, icon_key, short_description, sample_fee_ngn)
values
  ('paper-bags', 1, 'Paper Bags', 'paper-bag', '[SAMPLE] Learn custom paper bag die-lines, creasing, handle finishing, and brand print production.', 25000),
  ('graphics-design', 2, 'Graphics Design', 'graphics-design', '[SAMPLE] Master layout, typography, colour separation, and print-ready artwork preparation.', 30000),
  ('keyholders', 3, 'Keyholders', 'keyholder', '[SAMPLE] Practical fabrication, acrylic/metal branding, resin doming, and batch finishing for keyholders.', 18000),
  ('frames', 4, 'Frames', 'frame', '[SAMPLE] Precision mitre cutting, glass/acrylic mounting, matting, and display frame assembly.', 22000),
  ('custom-boxes', 5, 'Custom Boxes', 'custom-box', '[SAMPLE] Structural packaging, rigid & folding carton templates, lamination, and quality checks.', 35000),
  ('medals', 6, 'Medals', 'medal', '[SAMPLE] Award medal casting/sublimation prep, ribbon attachment, and engraving workflows.', 20000),
  ('awards', 7, 'Awards', 'award', '[SAMPLE] Crystal, plaque, and acrylic award personalization, alignment, and presentation packaging.', 28000),
  ('screen-printing', 8, 'Screen Printing', 'screen-printing', '[SAMPLE] Mesh prep, emulsion exposure, registration, ink curing, and multi-surface screen printing.', 32000),
  ('jotters', 9, 'Jotters', 'jotter', '[SAMPLE] Cover design, paper collation, spiral/perfect binding, trimming, and branded jotter production.', 24000),
  ('typing-and-printing', 10, 'Typing and Printing', 'typing-printing', '[SAMPLE] Fast document typesetting, formatting, imposition, and high-volume print operations.', 15000)
on conflict (slug) do nothing;
