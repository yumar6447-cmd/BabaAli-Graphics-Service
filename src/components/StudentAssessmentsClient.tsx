"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import type { AssessmentAttemptItem, AssessmentItem } from "@/lib/types";

export interface PublicAssessmentRow
  extends Omit<AssessmentItem, "questions"> {
  course_title: string;
  questions: { id: string; prompt: string; options: string[]; points: number }[];
  attempt?: AssessmentAttemptItem;
}

export function StudentAssessmentsClient({
  items,
}: {
  items: PublicAssessmentRow[];
}) {
  const router = useRouter();
  const [answersByAssessment, setAnswersByAssessment] = useState<
    Record<string, Record<string, number>>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submitQuiz(assessmentId: string) {
    setBusyId(assessmentId);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/student/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessment_id: assessmentId,
          answers: answersByAssessment[assessmentId] ?? {},
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error ?? "Submission failed.");
        return;
      }
      setMsg(
        `Submitted! Score: ${data.attempt.score}/${data.attempt.max_score}`
      );
      router.refresh();
    } finally {
      setBusyId(null);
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

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center text-sm text-slate-500">
          No class assessments or quizzes published yet.
        </div>
      ) : (
        items.map((asm) => {
          const chosenMap = answersByAssessment[asm.id] ?? {};
          return (
            <div
              key={asm.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
                    {asm.course_title} · Max {asm.max_marks} pts
                  </span>
                  <h2 className="mt-1.5 text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                    {asm.title}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{asm.time_limit_minutes} minutes</span>
                    {asm.due_date && (
                      <span>
                        · Due {new Date(asm.due_date).toLocaleString()}
                      </span>
                    )}
                  </p>
                </div>

                {asm.attempt ? (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    Score: {asm.attempt.score}/{asm.attempt.max_score}
                  </span>
                ) : (
                  <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-[#DC2626]">
                    Open
                  </span>
                )}
              </div>

              {asm.instructions && (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {asm.instructions}
                </p>
              )}

              {asm.attempt ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <strong>Result ({asm.attempt.status}):</strong>{" "}
                  {asm.attempt.score} / {asm.attempt.max_score} —{" "}
                  {asm.attempt.feedback}
                </div>
              ) : (
                <div className="space-y-4 border-t border-[var(--border)] pt-4">
                  {asm.questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2"
                    >
                      <p className="text-sm font-bold text-[#0F2D6B] dark:text-white">
                        {qIdx + 1}. {q.prompt} ({q.points} pts)
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className={`flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                              chosenMap[q.id] === optIdx
                                ? "border-[#1D4ED8] bg-blue-50 text-[#0F2D6B] dark:bg-blue-950 dark:text-white"
                                : "border-[var(--border)] bg-[var(--card)]"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`${asm.id}-${q.id}`}
                              checked={chosenMap[q.id] === optIdx}
                              onChange={() =>
                                setAnswersByAssessment((prev) => ({
                                  ...prev,
                                  [asm.id]: {
                                    ...(prev[asm.id] ?? {}),
                                    [q.id]: optIdx,
                                  },
                                }))
                              }
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    disabled={busyId === asm.id}
                    onClick={() => submitQuiz(asm.id)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
                  >
                    {busyId === asm.id && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Submit Assessment</span>
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
