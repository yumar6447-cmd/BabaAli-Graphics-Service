"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { ClassIcon } from "./ClassIcon";
import type { CourseItem, EnrollmentItem, SectionItem } from "@/lib/types";

interface StudentCoursesClientProps {
  courses: CourseItem[];
  sections: SectionItem[];
  enrollments: EnrollmentItem[];
}

export function StudentCoursesClient({
  courses,
  sections,
  enrollments,
}: StudentCoursesClientProps) {
  const router = useRouter();
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [selectedSections, setSelectedSections] = useState<
    Record<string, string>
  >({});
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleEnroll(courseId: string) {
    setEnrollingId(courseId);
    setMsg(null);
    setErr(null);
    try {
      const courseSections = sections.filter((s) => s.course_id === courseId);
      const sectionId =
        selectedSections[courseId] || courseSections[0]?.id || null;
      const res = await fetch("/api/student/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "enroll",
          course_id: courseId,
          section_id: sectionId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error ?? "Could not enroll.");
        return;
      }
      setMsg("Enrolled! Open the class to view Lessons, Engage & Activities.");
      router.refresh();
    } finally {
      setEnrollingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-[#B91C1C]">
          {err}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => {
          const enrollment = enrollments.find((e) => e.course_id === course.id);
          const courseSections = sections.filter(
            (s) => s.course_id === course.id
          );

          return (
            <div
              key={course.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
                    <ClassIcon iconKey={course.icon_key} className="h-6 w-6" />
                  </div>
                  {enrollment ? (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      Enrolled
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Class {course.sort_order}
                    </span>
                  )}
                </div>

                <h2 className="mt-4 text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                  {course.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {course.short_description}
                </p>

                {enrollment && (
                  <div className="mt-4 space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>Progress</span>
                      <span>{enrollment.progress_percent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-[#1D4ED8]"
                        style={{ width: `${enrollment.progress_percent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-2 border-t border-[var(--border)] pt-4">
                {enrollment ? (
                  <Link
                    href={`/portal/courses/${course.slug}`}
                    className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#1D4ED8] px-4 text-sm font-bold text-white hover:bg-[#1E40AF]"
                  >
                    Open Class (Engage · Lessons · Activities)
                  </Link>
                ) : (
                  <>
                    {courseSections.length > 0 && (
                      <select
                        value={
                          selectedSections[course.id] ?? courseSections[0].id
                        }
                        onChange={(e) =>
                          setSelectedSections((prev) => ({
                            ...prev,
                            [course.id]: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 text-xs"
                      >
                        {courseSections.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} · {s.schedule_text}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      disabled={enrollingId === course.id}
                      onClick={() => handleEnroll(course.id)}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
                    >
                      {enrollingId === course.id && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      <span>
                        Enroll ([SAMPLE] ₦
                        {course.sample_fee_ngn.toLocaleString("en-NG")})
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
