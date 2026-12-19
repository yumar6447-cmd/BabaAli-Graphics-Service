import { Suspense } from "react";
import QRCode from "qrcode";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import {
  ProfileManager,
  type EnrolledCourseSummary,
  type GradeReportRow,
} from "@/components/ProfileManager";
import type {
  AchievementItem,
  AttendanceItem,
  LoginActivityItem,
  PaymentItem,
} from "@/lib/types";

async function ProfileContent() {
  const [ctx, settings, supabase] = await Promise.all([
    requireAuth("/portal/profile"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  let loginActivity: LoginActivityItem[] = [];
  let enrolledCourses: EnrolledCourseSummary[] = [];
  const grades: GradeReportRow[] = [];
  let attendance: AttendanceItem[] = [];
  let payments: PaymentItem[] = [];
  let achievements: AchievementItem[] = [];

  if (supabase) {
    const [
      logRes,
      enrRes,
      attRes,
      payRes,
      achRes,
      actSubRes,
      asgSubRes,
      asmAttRes,
    ] = await Promise.all([
      supabase
        .from("login_activity")
        .select("*")
        .eq("user_id", ctx.userId)
        .order("logged_in_at", { ascending: false })
        .limit(20),
      supabase
        .from("enrollments")
        .select("progress_percent, status, courses(title), sections(name)")
        .eq("student_id", ctx.userId),
      supabase
        .from("attendance_records")
        .select("*")
        .eq("student_id", ctx.userId)
        .order("session_date", { ascending: false }),
      supabase
        .from("payments")
        .select("*")
        .eq("student_id", ctx.userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("achievements")
        .select("*")
        .eq("student_id", ctx.userId),
      supabase
        .from("activity_submissions")
        .select("marks, status, activities(title, max_marks)")
        .eq("student_id", ctx.userId),
      supabase
        .from("assignment_submissions")
        .select("marks, status, assignments(title, max_marks)")
        .eq("student_id", ctx.userId),
      supabase
        .from("assessment_attempts")
        .select("score, max_score, status, assessments(title)")
        .eq("student_id", ctx.userId),
    ]);

    loginActivity = (logRes.data ?? []) as LoginActivityItem[];
    attendance = (attRes.data ?? []) as AttendanceItem[];
    payments = (payRes.data ?? []) as PaymentItem[];
    achievements = (achRes.data ?? []) as AchievementItem[];

    enrolledCourses = (enrRes.data ?? []).map((e) => {
      const c = Array.isArray(e.courses) ? e.courses[0] : e.courses;
      const s = Array.isArray(e.sections) ? e.sections[0] : e.sections;
      return {
        course_title: (c as { title?: string } | null)?.title ?? "Class",
        section_name: (s as { name?: string } | null)?.name ?? null,
        progress_percent: e.progress_percent,
        status: e.status,
      };
    });

    for (const s of actSubRes.data ?? []) {
      const a = Array.isArray(s.activities) ? s.activities[0] : s.activities;
      const info = a as { title?: string; max_marks?: number } | null;
      grades.push({
        label: `Activity: ${info?.title ?? "Activity"}`,
        score: s.marks !== null ? `${s.marks}/${info?.max_marks ?? 100}` : "Pending",
        status: s.status,
      });
    }
    for (const s of asgSubRes.data ?? []) {
      const a = Array.isArray(s.assignments) ? s.assignments[0] : s.assignments;
      const info = a as { title?: string; max_marks?: number } | null;
      grades.push({
        label: `Assignment: ${info?.title ?? "Assignment"}`,
        score: s.marks !== null ? `${s.marks}/${info?.max_marks ?? 100}` : "Pending",
        status: s.status,
      });
    }
    for (const s of asmAttRes.data ?? []) {
      const a = Array.isArray(s.assessments) ? s.assessments[0] : s.assessments;
      const info = a as { title?: string } | null;
      grades.push({
        label: `Assessment: ${info?.title ?? "Assessment"}`,
        score: `${s.score}/${s.max_score}`,
        status: s.status,
      });
    }
  }

  const idQrDataUrl = await QRCode.toDataURL(
    `BGSC-ID:${ctx.profile.student_code ?? ctx.userId}`,
    { width: 120, margin: 1 }
  ).catch(() => "");

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Student Account
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Profile &amp; Help
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Update your profile photo, details, theme, password, download your
            Student ID &amp; PDF reports, and review login devices.
          </p>
        </div>

        <ProfileManager
          portalName={settings.portal_name}
          initialProfile={ctx.profile}
          loginActivity={loginActivity}
          policyText={settings.privacy_policy_text}
          policyVersion={settings.privacy_version}
          enrolledCourses={enrolledCourses}
          grades={grades}
          attendance={attendance}
          payments={payments}
          achievements={achievements}
          idQrDataUrl={idQrDataUrl}
        />
      </div>
    </PortalShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading profile...
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
