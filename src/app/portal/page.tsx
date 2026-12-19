import { Suspense } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Calendar,
  Camera,
  ClipboardCheck,
  FileText,
  Megaphone,
  Shield,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings, getPublishedCourses } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { PrivacyGate } from "@/components/PrivacyGate";
import { ClassIcon } from "@/components/ClassIcon";
import type { AnnouncementItem, EventItem } from "@/lib/types";

async function PortalHomeContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ error?: string }>;
}) {
  const [ctx, settings, courses, params, supabase] = await Promise.all([
    requireAuth("/portal"),
    getPublicSiteSettings(),
    getPublishedCourses(),
    searchParamsPromise,
    createServerSupabaseClient(),
  ]);

  const needsPrivacyAcceptance =
    !ctx.profile.privacy_accepted_at ||
    ctx.profile.privacy_version !== settings.privacy_version;

  let enrolled: {
    course_id: string;
    progress_percent: number;
    title: string;
    slug: string;
    icon_key: string;
  }[] = [];
  let announcements: AnnouncementItem[] = [];
  let events: EventItem[] = [];
  let certCount = 0;

  if (supabase && !needsPrivacyAcceptance) {
    const [eRes, aRes, evRes, certRes] = await Promise.all([
      supabase
        .from("enrollments")
        .select("course_id, progress_percent, courses(title, slug, icon_key)")
        .eq("student_id", ctx.userId),
      supabase
        .from("announcements")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(4),
      supabase
        .from("events")
        .select("*")
        .eq("is_published", true)
        .order("starts_at", { ascending: true })
        .limit(4),
      supabase
        .from("certificates")
        .select("id", { count: "exact", head: true })
        .eq("student_id", ctx.userId),
    ]);

    enrolled = (eRes.data ?? []).map((row) => {
      const c = Array.isArray(row.courses) ? row.courses[0] : row.courses;
      const info = c as { title?: string; slug?: string; icon_key?: string } | null;
      return {
        course_id: row.course_id,
        progress_percent: row.progress_percent,
        title: info?.title ?? "Class",
        slug: info?.slug ?? "",
        icon_key: info?.icon_key ?? "graphics-design",
      };
    });
    announcements = (aRes.data ?? []) as AnnouncementItem[];
    events = (evRes.data ?? []) as EventItem[];
    certCount = certRes.count ?? 0;
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-6 animate-fade-up">
        {params.error === "forbidden" && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-[#B91C1C] dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            Access restricted: your current role ({ctx.profile.role}) cannot
            open that workspace.
          </div>
        )}

        {needsPrivacyAcceptance ? (
          <PrivacyGate
            policyText={settings.privacy_policy_text}
            policyVersion={settings.privacy_version}
          />
        ) : (
          <>
            {/* Welcome Banner */}
            <section className="rounded-3xl bg-gradient-to-r from-[#0F2D6B] to-[#1D4ED8] p-6 text-white shadow-md sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span className="inline-block rounded-full bg-[#DC2626] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                    {ctx.profile.role} Dashboard
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                    Welcome, {ctx.profile.full_name || ctx.email}
                  </h1>
                  <p className="mt-1 text-sm text-blue-100">
                    {ctx.profile.student_code
                      ? `Portal ID: ${ctx.profile.student_code} · `
                      : ""}
                    {settings.portal_name}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ctx.profile.role === "admin" && (
                    <Link
                      href="/admin"
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-bold text-white hover:bg-[#B91C1C]"
                    >
                      <Shield className="h-4 w-4" />
                      <span>Open Admin Studio</span>
                    </Link>
                  )}
                  <Link
                    href="/portal/courses"
                    className="inline-flex h-11 items-center rounded-xl bg-white px-4 text-sm font-bold text-[#0F2D6B] hover:bg-blue-50"
                  >
                    Browse 10 Classes
                  </Link>
                </div>
              </div>
            </section>

            {/* Quick Stats */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/portal/courses"
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm hover:border-[#1D4ED8]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    My Courses
                  </span>
                  <BookOpen className="h-5 w-5 text-[#1D4ED8]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
                  {enrolled.length} / {courses.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">Enrolled classes</p>
              </Link>

              <Link
                href="/portal/activities"
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm hover:border-[#1D4ED8]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Class Activities
                  </span>
                  <Camera className="h-5 w-5 text-[#DC2626]" />
                </div>
                <p className="mt-2 text-base font-extrabold text-[#0F2D6B] dark:text-white">
                  Upload Work
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Practical photo tasks
                </p>
              </Link>

              <Link
                href="/portal/assignments"
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm hover:border-[#1D4ED8]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Assignments &amp; Quizzes
                  </span>
                  <ClipboardCheck className="h-5 w-5 text-[#1D4ED8]" />
                </div>
                <p className="mt-2 text-base font-extrabold text-[#0F2D6B] dark:text-white">
                  View Deadlines
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Submit &amp; check marks
                </p>
              </Link>

              <Link
                href="/portal/certificates"
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm hover:border-[#1D4ED8]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Certificates
                  </span>
                  <Award className="h-5 w-5 text-[#DC2626]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
                  {certCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  QR-verified downloads
                </p>
              </Link>
            </section>

            {/* Announcements & Upcoming Events */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3">
                <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
                  <Megaphone className="h-5 w-5 text-[#DC2626]" />
                  <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                    Announcements
                  </h2>
                </div>
                {announcements.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No announcements posted yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {announcements.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
                      >
                        <p className="font-bold text-[#0F2D6B] dark:text-white">
                          {a.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {a.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-[#1D4ED8]" />
                    <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                      Upcoming Classes &amp; Events
                    </h2>
                  </div>
                  <Link
                    href="/portal/calendar"
                    className="text-xs font-bold text-[#DC2626] hover:underline"
                  >
                    Full Calendar →
                  </Link>
                </div>
                {events.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No upcoming events scheduled.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
                      >
                        <div>
                          <p className="font-bold text-[#0F2D6B] dark:text-white">
                            {ev.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {ev.location}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8]">
                          {new Date(ev.starts_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* My Enrolled Courses or Quick Enroll */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#1D4ED8]" />
                  <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                    {enrolled.length > 0
                      ? "My Courses & Progress"
                      : "All 10 BabaAli Training Classes"}
                  </h2>
                </div>
                <Link
                  href="/portal/courses"
                  className="text-xs font-bold text-[#DC2626] hover:underline"
                >
                  Open Courses Directory →
                </Link>
              </div>

              {enrolled.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {enrolled.map((e) => (
                    <Link
                      key={e.course_id}
                      href={`/portal/courses/${e.slug}`}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[#1D4ED8]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8]">
                          <ClassIcon iconKey={e.icon_key} className="h-5 w-5" />
                        </div>
                        <p className="font-bold text-[#0F2D6B] dark:text-white">
                          {e.title}
                        </p>
                      </div>
                      <div className="mt-3 space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>Progress</span>
                          <span className="font-bold">{e.progress_percent}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#1D4ED8]"
                            style={{ width: `${e.progress_percent}%` }}
                          />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {courses.map((course) => (
                    <Link
                      key={course.id}
                      href="/portal/courses"
                      className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 hover:border-[#1D4ED8]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
                        <ClassIcon iconKey={course.icon_key} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#0F2D6B] dark:text-white">
                          {course.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Class {course.sort_order}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </PortalShell>
  );
}

export default function PortalPage(props: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading BabaAli Student Portal...
        </div>
      }
    >
      <PortalHomeContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
