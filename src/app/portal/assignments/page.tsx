import { Suspense } from "react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import {
  StudentSubmissionsClient,
  type StudentTaskRow,
} from "@/components/StudentSubmissionsClient";

async function AssignmentsContent() {
  const [ctx, settings, supabase] = await Promise.all([
    requireAuth("/portal/assignments"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  let items: StudentTaskRow[] = [];
  if (supabase) {
    const [{ data: assignments }, { data: subs }, { data: courses }] =
      await Promise.all([
        supabase
          .from("assignments")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("assignment_submissions")
          .select("*")
          .eq("student_id", ctx.userId),
        supabase.from("courses").select("id, title"),
      ]);

    const courseMap = new Map((courses ?? []).map((c) => [c.id, c.title]));
    items = (assignments ?? []).map((a) => {
      const sub = (subs ?? []).find((s) => s.assignment_id === a.id);
      return {
        id: a.id,
        course_title: courseMap.get(a.course_id) ?? "Class",
        title: a.title,
        instructions: a.instructions,
        attachment_url: a.attachment_url,
        attachment_name: a.attachment_name,
        due_date: a.due_date,
        max_marks: a.max_marks,
        submission: sub
          ? {
              id: sub.id,
              file_path: sub.file_url,
              file_name: sub.file_name,
              notes: sub.notes,
              marks: sub.marks,
              feedback: sub.feedback,
              status: sub.status,
              submitted_at: sub.submitted_at,
            }
          : undefined,
      };
    });
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Coursework
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Assignments
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Submit assignment files (PDF, DOCX, ZIP, or image, max 10MB) and
            check marks &amp; feedback.
          </p>
        </div>

        <StudentSubmissionsClient kind="assignment" items={items} />
      </div>
    </PortalShell>
  );
}

export default function AssignmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading assignments...
        </div>
      }
    >
      <AssignmentsContent />
    </Suspense>
  );
}
