export type UserRole = "admin" | "trainer" | "student";

export interface NotificationPrefs {
  email: boolean;
  announcements: boolean;
  deadlines: boolean;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  student_code: string | null;
  phone: string;
  address: string;
  avatar_url: string | null;
  theme: "light" | "dark" | "system";
  notification_prefs: NotificationPrefs;
  privacy_accepted_at: string | null;
  privacy_version: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseItem {
  id: string;
  slug: string;
  sort_order: number;
  title: string;
  icon_key: string;
  short_description: string;
  sample_fee_ngn: number;
  is_published: boolean;
}

export interface SectionItem {
  id: string;
  course_id: string;
  name: string;
  schedule_text: string;
  room_or_mode: string;
  trainer_id: string | null;
  start_date: string | null;
  end_date: string | null;
  capacity: number;
  is_published: boolean;
}

export interface EnrollmentItem {
  id: string;
  student_id: string;
  course_id: string;
  section_id: string | null;
  status: "active" | "completed" | "dropped";
  progress_percent: number;
  enrolled_at: string;
}

export interface LessonItem {
  id: string;
  course_id: string;
  sort_order: number;
  title: string;
  content_markdown: string;
  video_url: string | null;
  image_url: string | null;
  attachment_url: string | null;
  attachment_name: string | null;
  is_published: boolean;
  created_at: string;
}

export interface EngagePostItem {
  id: string;
  course_id: string;
  author_id: string;
  post_type: "discussion" | "question" | "announcement";
  title: string;
  body: string;
  is_pinned: boolean;
  is_published: boolean;
  created_at: string;
  author?: { full_name: string; role: UserRole };
}

export interface AttendanceItem {
  id: string;
  course_id: string;
  section_id: string | null;
  student_id: string;
  session_date: string;
  status: "present" | "late" | "absent" | "excused";
  notes: string;
}

export interface ActivityItem {
  id: string;
  course_id: string;
  section_id: string | null;
  title: string;
  instructions: string;
  attachment_url: string | null;
  attachment_name: string | null;
  due_date: string | null;
  max_marks: number;
  is_published: boolean;
  created_at: string;
}

export interface ActivitySubmissionItem {
  id: string;
  activity_id: string;
  student_id: string;
  photo_url: string;
  notes: string;
  marks: number | null;
  feedback: string;
  status: "submitted" | "graded" | "resubmit";
  submitted_at: string;
  graded_at: string | null;
}

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  options: string[];
  correct_index?: number;
  points: number;
}

export interface AssessmentItem {
  id: string;
  course_id: string;
  section_id: string | null;
  title: string;
  instructions: string;
  attachment_url: string | null;
  attachment_name: string | null;
  due_date: string | null;
  max_marks: number;
  time_limit_minutes: number;
  questions: AssessmentQuestion[];
  is_published: boolean;
  created_at: string;
}

export interface AssessmentAttemptItem {
  id: string;
  assessment_id: string;
  student_id: string;
  answers: Record<string, number>;
  score: number;
  max_score: number;
  feedback: string;
  status: "submitted" | "graded";
  submitted_at: string;
}

export interface AssignmentItem {
  id: string;
  course_id: string;
  section_id: string | null;
  title: string;
  instructions: string;
  attachment_url: string | null;
  attachment_name: string | null;
  due_date: string | null;
  max_marks: number;
  is_published: boolean;
  created_at: string;
}

export interface AssignmentSubmissionItem {
  id: string;
  assignment_id: string;
  student_id: string;
  file_url: string;
  file_name: string;
  notes: string;
  marks: number | null;
  feedback: string;
  status: "submitted" | "graded" | "resubmit";
  submitted_at: string;
  graded_at: string | null;
}

export interface EventItem {
  id: string;
  course_id: string | null;
  section_id: string | null;
  title: string;
  description: string;
  event_type: "class" | "deadline" | "workshop" | "exam" | "general";
  starts_at: string;
  ends_at: string | null;
  location: string;
  is_published: boolean;
}

export interface AnnouncementItem {
  id: string;
  course_id: string | null;
  title: string;
  body: string;
  is_pinned: boolean;
  is_published: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface MessageItem {
  id: string;
  sender_id: string;
  recipient_id: string;
  course_id: string | null;
  subject: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface CertificateItem {
  id: string;
  certificate_number: string;
  student_id: string;
  course_id: string;
  file_url: string;
  file_type: "pdf" | "image";
  file_name: string;
  issued_at: string;
  notes: string;
  is_revoked: boolean;
}

export interface AchievementItem {
  id: string;
  student_id: string;
  badge_key: string;
  title: string;
  description: string;
  awarded_at: string;
}

export interface PaymentItem {
  id: string;
  student_id: string;
  course_id: string | null;
  reference: string;
  receipt_number: string | null;
  amount_ngn: number;
  currency: string;
  status: "pending" | "success" | "failed";
  channel: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface LoginActivityItem {
  id: string;
  user_id: string;
  logged_in_at: string;
  device_label: string;
  browser: string;
  os: string;
  ip_hint: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface SiteSettings {
  id: number;
  portal_name: string;
  tagline: string;
  hero_title?: string;
  hero_subtitle?: string;
  contact_hours?: string;
  nav_links?: NavLinkItem[];
  phones: string[];
  email: string;
  whatsapp_number: string;
  primary_blue: string;
  primary_red: string;
  logo_url: string | null;
  privacy_version: string;
  privacy_policy_text: string;
  faqs: FaqItem[];
}

export interface CmsPageItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  hero_image_url: string | null;
  is_published: boolean;
  sort_order: number;
  updated_at: string;
}

export interface AdminActivityLogItem {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}
