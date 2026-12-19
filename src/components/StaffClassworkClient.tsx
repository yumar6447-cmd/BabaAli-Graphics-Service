"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Paperclip,
  Plus,
} from "lucide-react";
import { ConfirmButton } from "./ConfirmButton";
import type {
  ActivityItem,
  AssessmentItem,
  AssessmentQuestion,
  AssignmentItem,
  CourseItem,
  SectionItem,
} from "@/lib/types";

export interface StaffSubmissionRow {
  id: string;
  kind: "activity_submission" | "assignment_submission" | "assessment_attempt";
  item_title: string;
  course_title: string;
  student_name: string;
  student_email: string;
  file_path?: string;
  file_name?: string;
  notes?: string;
  marks: number | null;
  max_marks: number;
  feedback: string;
  status: string;
  submitted_at: string;
}

interface StaffClassworkClientProps {
  courses: CourseItem[];
  sections: SectionItem[];
  activities: ActivityItem[];
  assessments: AssessmentItem[];
  assignments: AssignmentItem[];
  submissions: StaffSubmissionRow[];
}

export function StaffClassworkClient({
  courses,
  sections,
  activities,
  assessments,
  assignments,
  submissions,
}: StaffClassworkClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "assignment" | "assessment" | "activity" | "grading"
  >("assignment");

  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [sectionId, setSectionId] = useState("");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [maxMarks, setMaxMarks] = useState(100);
  const [timeLimit, setTimeLimit] = useState(30);
  const [isPublished, setIsPublished] = useState(true);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [questions, setQuestions] = useState<AssessmentQuestion[]>([
    {
      id: "q1",
      prompt: "[SAMPLE] What is the recommended bleed margin for print artwork?",
      options: ["0mm", "3mm", "25mm", "50mm"],
      correct_index: 1,
      points: 10,
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [gradeDrafts, setGradeDrafts] = useState<
    Record<string, { marks: string; feedback: string }>
  >({});

  const filteredSections = sections.filter((s) => s.course_id === courseId);

  async function handleAttachmentUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("bucket", "course-materials");
      fd.append("folder", courseId || "general");
      fd.append("file", file);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error ?? "Upload failed.");
        return;
      }
      setAttachmentUrl(data.path);
      setAttachmentName(data.fileName);
    } finally {
      setUploading(false);
    }
  }

  function addQuestion() {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q${prev.length + 1}-${Date.now().toString(36)}`,
        prompt: "",
        options: ["Option A", "Option B", "Option C", "Option D"],
        correct_index: 0,
        points: 10,
      },
    ]);
  }

  async function createClasswork(e: React.FormEvent) {
    e.preventDefault();
    if (tab === "grading") return;

    setSaving(true);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/staff/classwork", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: tab,
          course_id: courseId,
          section_id: sectionId || null,
          title,
          instructions,
          attachment_url: attachmentUrl,
          attachment_name: attachmentName,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
          max_marks: maxMarks,
          time_limit_minutes: timeLimit,
          questions: tab === "assessment" ? questions : undefined,
          is_published: isPublished,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to save.");
        return;
      }

      setTitle("");
      setInstructions("");
      setDueDate("");
      setAttachmentUrl(null);
      setAttachmentName(null);
      setFeedbackMsg(`Created ${tab} successfully!`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(
    kind: "activity" | "assessment" | "assignment",
    id: string,
    nextVal: boolean
  ) {
    await fetch("/api/staff/classwork", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, is_published: nextVal }),
    });
    router.refresh();
  }

  async function deleteItem(
    kind: "activity" | "assessment" | "assignment",
    id: string
  ) {
    await fetch(
      `/api/staff/classwork?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    setFeedbackMsg("Item deleted.");
    router.refresh();
  }

  async function openPrivateFile(bucket: string, path: string) {
    const res = await fetch(
      `/api/files/signed-url?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(path)}`
    );
    const data = await res.json().catch(() => ({}));
    if (data.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } else {
      setErrorMsg(data.error ?? "Could not open file.");
    }
  }

  async function submitGrade(row: StaffSubmissionRow) {
    const draft = gradeDrafts[row.id] ?? {
      marks: String(row.marks ?? row.max_marks),
      feedback: row.feedback ?? "",
    };
    const res = await fetch("/api/staff/classwork", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "grade",
        kind: row.kind,
        submission_id: row.id,
        marks: Number(draft.marks),
        feedback: draft.feedback,
        status: "graded",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.error ?? "Failed to save grade.");
      return;
    }
    setFeedbackMsg(`Saved grade for ${row.student_name}.`);
    router.refresh();
  }

  const courseName = (id: string) =>
    courses.find((c) => c.id === id)?.title ?? "Course";

  const currentList =
    tab === "activity"
      ? activities.map((x) => ({ ...x, kind: "activity" as const }))
      : tab === "assessment"
      ? assessments.map((x) => ({ ...x, kind: "assessment" as const }))
      : assignments.map((x) => ({ ...x, kind: "assignment" as const }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { key: "assignment", label: `Assignments (${assignments.length})`, icon: FileText },
          { key: "assessment", label: `Class Assessments (${assessments.length})`, icon: ClipboardCheck },
          { key: "activity", label: `Class Activities (${activities.length})`, icon: Camera },
          { key: "grading", label: `Grading Queue (${submissions.length})`, icon: CheckCircle2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
                active
                  ? "bg-[#DC2626] text-white shadow-sm"
                  : "border border-[var(--border)] bg-[var(--card)] text-[#0F2D6B] hover:border-[#1D4ED8] dark:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {feedbackMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-[#B91C1C] dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {courses.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-sm text-slate-500">
          No courses available for your account yet.
        </div>
      ) : tab === "grading" ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Student Submissions &amp; Grading
          </h2>
          {submissions.length === 0 ? (
            <p className="text-sm text-slate-500">No student submissions yet.</p>
          ) : (
            <div className="space-y-4">
              {submissions.map((row) => {
                const draft = gradeDrafts[row.id] ?? {
                  marks: row.marks !== null ? String(row.marks) : "",
                  feedback: row.feedback ?? "",
                };
                return (
                  <div
                    key={row.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold uppercase text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
                          {row.kind.replace("_", " ")} · {row.course_title}
                        </span>
                        <h3 className="mt-1 font-extrabold text-[#0F2D6B] dark:text-white">
                          {row.item_title}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Student: <strong>{row.student_name}</strong> ({row.student_email}) ·{" "}
                          {new Date(row.submitted_at).toLocaleString()}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase ${
                          row.status === "graded"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>

                    {row.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Student note: {row.notes}
                      </p>
                    )}

                    {row.file_path && (
                      <button
                        type="button"
                        onClick={() => openPrivateFile("submissions", row.file_path!)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1D4ED8] px-3 text-xs font-bold text-[#1D4ED8] hover:bg-blue-50"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        <span>View Uploaded File ({row.file_name || "Submission"})</span>
                      </button>
                    )}

                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                          Marks (Max {row.max_marks})
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={row.max_marks}
                          value={draft.marks}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [row.id]: { ...draft, marks: e.target.value },
                            }))
                          }
                          className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-7">
                        <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                          Trainer / Admin Feedback
                        </label>
                        <input
                          type="text"
                          value={draft.feedback}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [row.id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          placeholder="Great alignment and clean finishing..."
                          className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
                        />
                      </div>
                      <div className="flex items-end sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => submitGrade(row)}
                          className="h-10 w-full rounded-lg bg-[#DC2626] px-3 text-xs font-bold text-white hover:bg-[#B91C1C]"
                        >
                          Save Grade
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Create Form */}
          <form
            onSubmit={createClasswork}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4 lg:col-span-6"
          >
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Add New{" "}
              {tab === "assignment"
                ? "Assignment"
                : tab === "assessment"
                ? "Class Assessment (Quiz / Test)"
                : "Class Activity (Practical Photo)"}
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Course
                </label>
                <select
                  value={courseId}
                  onChange={(e) => {
                    setCourseId(e.target.value);
                    setSectionId("");
                  }}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Section (Optional)
                </label>
                <select
                  value={sectionId}
                  onChange={(e) => setSectionId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
                >
                  <option value="">All sections in course</option>
                  {filteredSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g. [SAMPLE] Week 1 ${tab} task`}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                Instructions
              </label>
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Describe steps, materials, and submission expectations..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Due Date
                </label>
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Max Marks
                </label>
                <input
                  type="number"
                  min={1}
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(Number(e.target.value))}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
                />
              </div>
              {tab === "assessment" && (
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Minutes
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={timeLimit}
                    onChange={(e) => setTimeLimit(Number(e.target.value))}
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                Reference Attachment (PDF / Image / Doc, max 10MB)
              </label>
              <input
                type="file"
                onChange={handleAttachmentUpload}
                className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#1D4ED8]"
              />
              {uploading && (
                <p className="mt-1 text-xs text-[#1D4ED8]">Uploading...</p>
              )}
              {attachmentName && (
                <p className="mt-1 text-xs font-semibold text-emerald-700">
                  Attached: {attachmentName}
                </p>
              )}
            </div>

            {tab === "assessment" && (
              <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase text-[#0F2D6B] dark:text-white">
                    Quiz Questions ({questions.length})
                  </p>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>

                {questions.map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3"
                  >
                    <input
                      value={q.prompt}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, idx) =>
                            idx === qIdx ? { ...item, prompt: e.target.value } : item
                          )
                        )
                      }
                      placeholder={`Question ${qIdx + 1}`}
                      className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 text-xs font-semibold"
                    />
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-1.5">
                          <input
                            type="radio"
                            name={`correct-${q.id}`}
                            checked={q.correct_index === optIdx}
                            onChange={() =>
                              setQuestions((prev) =>
                                prev.map((item, idx) =>
                                  idx === qIdx
                                    ? { ...item, correct_index: optIdx }
                                    : item
                                )
                              )
                            }
                            title="Mark as correct option"
                          />
                          <input
                            value={opt}
                            onChange={(e) =>
                              setQuestions((prev) =>
                                prev.map((item, idx) =>
                                  idx === qIdx
                                    ? {
                                        ...item,
                                        options: item.options.map((o, i) =>
                                          i === optIdx ? e.target.value : o
                                        ),
                                      }
                                    : item
                                )
                              )
                            }
                            className="h-8 w-full rounded border border-[var(--border)] bg-[var(--background)] px-2 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded text-[#1D4ED8]"
              />
              <span>Publish immediately to students</span>
            </label>

            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save &amp; {isPublished ? "Publish" : "Save Draft"}</span>
            </button>
          </form>

          {/* Existing Items List */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4 lg:col-span-6">
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Existing {tab === "assignment" ? "Assignments" : tab === "assessment" ? "Assessments" : "Activities"}
            </h2>
            {currentList.length === 0 ? (
              <p className="text-sm text-slate-500">None created yet.</p>
            ) : (
              <div className="space-y-3">
                {currentList.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-[#1D4ED8] dark:text-blue-300">
                          {courseName(item.course_id)} · Max {item.max_marks} pts
                        </span>
                        <h3 className="font-extrabold text-[#0F2D6B] dark:text-white">
                          {item.title}
                        </h3>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.is_published
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {item.is_published ? "Published" : "Hidden"}
                      </span>
                    </div>
                    {item.instructions && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {item.instructions}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          togglePublish(item.kind, item.id, !item.is_published)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs font-bold hover:border-[#1D4ED8]"
                      >
                        {item.is_published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>Publish</span>
                          </>
                        )}
                      </button>

                      <ConfirmButton
                        onConfirm={() => deleteItem(item.kind, item.id)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
