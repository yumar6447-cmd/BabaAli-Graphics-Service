import { Suspense } from "react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { StudentCoursesClient } from "@/components/StudentCoursesClient";
import type { CourseItem, EnrollmentItem, SectionItem } from "@/lib/types";

async function StudentCoursesContent() {
  const [ctx, settings, supabase] = await Promise.all([
    requireAuth("/portal/courses"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  let courses: CourseItem[] = [];
  let sections: SectionItem[] = [];
  let enrollments: EnrollmentItem[] = [];

  if (supabase) {
    const [cRes, sRes, eRes] = await Promise.all([
      supabase
        .from("courses")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true }),
      supabase.from("sections").select("*").eq("is_published", true),
      supabase
        .from("enrollments")
        .select("*")
        .eq("student_id", ctx.userId),
    ]);
    courses = (cRes.data ?? []) as CourseItem[];
    sections = (sRes.data ?? []) as SectionItem[];
    enrollments = (eRes.data ?? []) as EnrollmentItem[];
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Training Curriculum
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Courses &amp; Classes
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Enroll in any of the 10 classes to unlock Engage discussions,
            practical Activities, Lessons, and Attendance tracking.
          </p>
        </div>

        <StudentCoursesClient
          courses={courses}
          sections={sections}
          enrollments={enrollments}
        />
      </div>
    </PortalShell>
  );
}

export default function StudentCoursesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading courses...
        </div>
      }
    >
      <StudentCoursesContent />
    </Suspense>
  );
}
