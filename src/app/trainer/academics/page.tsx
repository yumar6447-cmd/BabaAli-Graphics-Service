import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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

async function TrainerAcademicsContent() {
  const [ctx, settings] = await Promise.all([
    requireRole(["trainer", "admin"], "/trainer/academics"),
    getPublicSiteSettings(),
  ]);

  const admin = await createPrivilegedSupabaseClient();
  let courses: CourseItem[] = [];
  let sections: SectionItem[] = [];
  let lessons: LessonItem[] = [];
  let announcements: AnnouncementItem[] = [];
  let events: EventItem[] = [];
  const students: Profile[] = [];

  if (admin) {
    let allowedCourseIds: string[] | null = null;
    if (ctx.profile.role === "trainer") {
      const { data: tc } = await admin
        .from("trainer_courses")
        .select("course_id")
        .eq("trainer_id", ctx.userId);
      allowedCourseIds = (tc ?? []).map((r) => r.course_id);
    }

    const coursesQuery = admin
      .from("courses")
      .select("*")
      .order("sort_order", { ascending: true });
    if (allowedCourseIds !== null) {
      if (allowedCourseIds.length > 0) {
        coursesQuery.in("id", allowedCourseIds);
      } else {
        coursesQuery.eq("id", "00000000-0000-0000-0000-000000000000");
      }
    }

    const { data: cData } = await coursesQuery;
    courses = (cData ?? []) as CourseItem[];
    const ids = courses.map((c) => c.id);

    if (ids.length > 0) {
      const [sRes, lRes, aRes, eRes, stRes] = await Promise.all([
        admin.from("sections").select("*").in("course_id", ids),
        admin
          .from("lessons")
          .select("*")
          .in("course_id", ids)
          .order("sort_order", { ascending: true }),
        admin
          .from("announcements")
          .select("*")
          .in("course_id", ids)
          .order("created_at", { ascending: false }),
        admin
          .from("events")
          .select("*")
          .in("course_id", ids)
          .order("starts_at", { ascending: true }),
        admin
          .from("enrollments")
          .select("profiles(*)")
          .in("course_id", ids),
      ]);
      sections = (sRes.data ?? []) as SectionItem[];
      lessons = (lRes.data ?? []) as LessonItem[];
      announcements = (aRes.data ?? []) as AnnouncementItem[];
      events = (eRes.data ?? []) as EventItem[];

      const seen = new Set<string>();
      for (const row of stRes.data ?? []) {
        const p = Array.isArray(row.profiles)
          ? row.profiles[0]
          : row.profiles;
        const prof = p as Profile | null;
        if (prof && !seen.has(prof.id)) {
          seen.add(prof.id);
          students.push(prof);
        }
      }
    }
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <Link
          href="/trainer"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Trainer Console</span>
        </Link>

        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Assigned Courses Only
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Trainer Lessons, Sections &amp; Attendance
          </h1>
        </div>

        <AdminAcademicsClient
          isAdmin={false}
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

export default function TrainerAcademicsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading trainer academics...
        </div>
      }
    >
      <TrainerAcademicsContent />
    </Suspense>
  );
}
