import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { ClassIcon } from "@/components/ClassIcon";
import { CourseWorkspaceClient } from "@/components/CourseWorkspaceClient";
import type {
  ActivityItem,
  ActivitySubmissionItem,
  AttendanceItem,
  CourseItem,
  LessonItem,
} from "@/lib/types";

async function CourseDetailInner({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const [{ slug }, ctx, settings, supabase] = await Promise.all([
    paramsPromise,
    requireAuth("/portal/courses"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  if (!supabase) notFound();

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!course) notFound();

  const [
    lessonsRes,
    postsRes,
    repliesRes,
    actRes,
    actSubRes,
    attRes,
    asgRes,
    asgSubRes,
    asmRes,
    asmAttRes,
  ] = await Promise.all([
    supabase
      .from("lessons")
      .select("*")
      .eq("course_id", course.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("engage_posts")
      .select("*, profiles(full_name, role)")
      .eq("course_id", course.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("engage_replies")
      .select("*, profiles(full_name)")
      .order("created_at", { ascending: true }),
    supabase.from("activities").select("*").eq("course_id", course.id),
    supabase
      .from("activity_submissions")
      .select("*")
      .eq("student_id", ctx.userId),
    supabase
      .from("attendance_records")
      .select("*")
      .eq("course_id", course.id)
      .eq("student_id", ctx.userId)
      .order("session_date", { ascending: false }),
    supabase.from("assignments").select("*").eq("course_id", course.id),
    supabase
      .from("assignment_submissions")
      .select("*")
      .eq("student_id", ctx.userId),
    supabase.from("assessments").select("*").eq("course_id", course.id),
    supabase
      .from("assessment_attempts")
      .select("*")
      .eq("student_id", ctx.userId),
  ]);

  const posts = (postsRes.data ?? []).map((p) => {
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    return {
      ...p,
      author_name: prof?.full_name || "Member",
      author_role: prof?.role || "student",
    };
  });

  const replies = (repliesRes.data ?? []).map((r) => {
    const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    return {
      id: r.id,
      post_id: r.post_id,
      author_name: prof?.full_name || "Member",
      body: r.body,
      created_at: r.created_at,
    };
  });

  const gradesSummary: { label: string; score: string; status: string }[] = [];
  for (const act of actRes.data ?? []) {
    const sub = (actSubRes.data ?? []).find((s) => s.activity_id === act.id);
    if (sub) {
      gradesSummary.push({
        label: `Activity: ${act.title}`,
        score: sub.marks !== null ? `${sub.marks}/${act.max_marks}` : "Pending",
        status: sub.status,
      });
    }
  }
  for (const asg of asgRes.data ?? []) {
    const sub = (asgSubRes.data ?? []).find((s) => s.assignment_id === asg.id);
    if (sub) {
      gradesSummary.push({
        label: `Assignment: ${asg.title}`,
        score: sub.marks !== null ? `${sub.marks}/${asg.max_marks}` : "Pending",
        status: sub.status,
      });
    }
  }
  for (const asm of asmRes.data ?? []) {
    const att = (asmAttRes.data ?? []).find((s) => s.assessment_id === asm.id);
    if (att) {
      gradesSummary.push({
        label: `Assessment: ${asm.title}`,
        score: `${att.score}/${asm.max_marks}`,
        status: att.status,
      });
    }
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-6 animate-fade-up">
        <Link
          href="/portal/courses"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Courses</span>
        </Link>

        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
            <ClassIcon iconKey={course.icon_key} className="h-7 w-7" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase text-[#DC2626]">
              Class {course.sort_order}
            </span>
            <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
              {course.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {course.short_description}
            </p>
          </div>
        </div>

        <CourseWorkspaceClient
          course={course as CourseItem}
          lessons={(lessonsRes.data ?? []) as LessonItem[]}
          posts={posts}
          replies={replies}
          activities={(actRes.data ?? []) as ActivityItem[]}
          activitySubmissions={(actSubRes.data ?? []) as ActivitySubmissionItem[]}
          attendance={(attRes.data ?? []) as AttendanceItem[]}
          gradesSummary={gradesSummary}
        />
      </div>
    </PortalShell>
  );
}

export default function CourseDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading class workspace...
        </div>
      }
    >
      <CourseDetailInner paramsPromise={props.params} />
    </Suspense>
  );
}
