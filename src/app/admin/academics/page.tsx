import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { AdminAcademicsClient } from "@/components/AdminAcademicsClient";
import type {
  AnnouncementItem,
  CourseItem,
  EventItem,
  LessonItem,
  Profile,
  SectionItem,
} from "@/lib/types";

async function AdminAcademicsContent() {
  const [ctx, settings] = await Promise.all([
    requireRole(["admin"], "/admin/academics"),
    getPublicSiteSettings(),
  ]);

  const admin = await createPrivilegedSupabaseClient();
  let courses: CourseItem[] = [];
  let sections: SectionItem[] = [];
  let lessons: LessonItem[] = [];
  let announcements: AnnouncementItem[] = [];
  let events: EventItem[] = [];
  let students: Profile[] = [];

  if (admin) {
    const [cRes, sRes, lRes, aRes, eRes, stRes] = await Promise.all([
      admin.from("courses").select("*").order("sort_order", { ascending: true }),
      admin.from("sections").select("*").order("created_at", { ascending: false }),
      admin.from("lessons").select("*").order("sort_order", { ascending: true }),
      admin
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false }),
      admin.from("events").select("*").order("starts_at", { ascending: true }),
      admin.from("profiles").select("*").order("full_name", { ascending: true }),
    ]);

    courses = (cRes.data ?? []) as CourseItem[];
    sections = (sRes.data ?? []) as SectionItem[];
    lessons = (lRes.data ?? []) as LessonItem[];
    announcements = (aRes.data ?? []) as AnnouncementItem[];
    events = (eRes.data ?? []) as EventItem[];
    students = (stRes.data ?? []) as Profile[];
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Admin Studio
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Courses, Lessons, Sections &amp; Calendar
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Manage the 10 classes, sample fees, lessons, batch timetables,
            announcements, events, and attendance.
          </p>
        </div>

        <AdminAcademicsClient
          isAdmin={true}
          courses={courses}
          sections={sections}
          lessons={lessons}
          announcements={announcements}
          events={events}
          students={students}
        />
      </div>
    </PortalShell>
  );
}

export default function AdminAcademicsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading Academics Manager...
        </div>
      }
    >
      <AdminAcademicsContent />
    </Suspense>
  );
}
