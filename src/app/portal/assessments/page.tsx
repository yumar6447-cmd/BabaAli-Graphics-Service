import { Suspense } from "react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import {
  StudentAssessmentsClient,
  type PublicAssessmentRow,
} from "@/components/StudentAssessmentsClient";
import type { AssessmentAttemptItem, AssessmentQuestion } from "@/lib/types";

async function AssessmentsContent() {
  const [ctx, settings, supabase] = await Promise.all([
    requireAuth("/portal/assessments"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  let items: PublicAssessmentRow[] = [];
  if (supabase) {
    const [{ data: assessments }, { data: attempts }, { data: courses }] =
      await Promise.all([
        supabase
          .from("assessments")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("assessment_attempts")
          .select("*")
          .eq("student_id", ctx.userId),
        supabase.from("courses").select("id, title"),
      ]);

    const courseMap = new Map((courses ?? []).map((c) => [c.id, c.title]));

    // Strip correct_index before sending questions to client!
    items = (assessments ?? []).map((asm) => {
      const qs = Array.isArray(asm.questions)
        ? (asm.questions as AssessmentQuestion[]).map((q) => ({
            id: q.id,
            prompt: q.prompt,
            options: q.options,
            points: q.points,
          }))
        : [];
      const attempt = (attempts ?? []).find(
        (a) => a.assessment_id === asm.id
      ) as AssessmentAttemptItem | undefined;

      return {
        ...asm,
        course_title: courseMap.get(asm.course_id) ?? "Class",
        questions: qs,
        attempt,
      };
    });
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Quizzes &amp; Tests
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Class Assessment
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Complete quizzes and theory tests; scores are graded and recorded on
            the server.
          </p>
        </div>

        <StudentAssessmentsClient items={items} />
      </div>
    </PortalShell>
  );
}

export default function AssessmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading assessments...
        </div>
      }
    >
      <AssessmentsContent />
    </Suspense>
  );
}
