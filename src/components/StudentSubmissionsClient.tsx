"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileUp, Loader2, Paperclip } from "lucide-react";

export interface StudentTaskRow {
  id: string;
  course_title: string;
  title: string;
  instructions: string;
  attachment_url: string | null;
  attachment_name: string | null;
  due_date: string | null;
  max_marks: number;
  submission?: {
    id: string;
    file_path: string;
    file_name?: string;
    notes: string;
    marks: number | null;
    feedback: string;
    status: string;
    submitted_at: string;
  };
}

interface StudentSubmissionsClientProps {
  kind: "activity" | "assignment";
  items: StudentTaskRow[];
}

export function StudentSubmissionsClient({
  kind,
  items,
}: StudentSubmissionsClientProps) {
  const router = useRouter();
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleUploadAndSubmit(
    itemId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBusyId(itemId);
    setMsg(null);
    setErr(null);

    try {
      const fd = new FormData();
      fd.append("bucket", "submissions");
      fd.append("photoOnly", kind === "activity" ? "true" : "false");
      fd.append("file", file);

      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upData = await upRes.json().catch(() => ({}));
      if (!upRes.ok) {
        setErr(upData.error ?? "Upload failed.");
        return;
      }

      const payload =
        kind === "activity"
          ? {
              kind: "activity",
              activity_id: itemId,
              photo_url: upData.path,
              notes: notesById[itemId] ?? "",
            }
          : {
              kind: "assignment",
              assignment_id: itemId,
              file_url: upData.path,
              file_name: upData.fileName,
              notes: notesById[itemId] ?? "",
            };

      const subRes = await fetch("/api/student/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const subData = await subRes.json().catch(() => ({}));
      if (!subRes.ok) {
        setErr(subData.error ?? "Could not save submission.");
        return;
      }

      setMsg("Submission uploaded successfully!");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function openPrivateFile(bucket: string, path: string) {
    const res = await fetch(
      `/api/files/signed-url?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(path)}`
    );
    const data = await res.json().catch(() => ({}));
    if (data.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } else {
      setErr(data.error ?? "Could not open file.");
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
          No {kind === "activity" ? "class activities" : "assignments"} published
          yet.
        </div>
      ) : (
        items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
                  {item.course_title} · Max {item.max_marks} pts
                </span>
                <h2 className="mt-1.5 text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                  {item.title}
                </h2>
                {item.due_date && (
                  <p className="text-xs font-semibold text-[#DC2626]">
                    Due: {new Date(item.due_date).toLocaleString()}
                  </p>
                )}
              </div>

              {item.submission ? (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                    item.submission.status === "graded"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {item.submission.status === "graded"
                    ? `Score: ${item.submission.marks}/${item.max_marks}`
                    : "Submitted"}
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Pending
                </span>
              )}
            </div>

            {item.instructions && (
              <p className="whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                {item.instructions}
              </p>
            )}

            {item.attachment_url && (
              <button
                type="button"
                onClick={() =>
                  openPrivateFile("course-materials", item.attachment_url!)
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#1D4ED8] px-3.5 text-xs font-bold text-[#1D4ED8]"
              >
                <Paperclip className="h-3.5 w-3.5" />
                <span>
                  Download Brief ({item.attachment_name ?? "Attachment"})
                </span>
              </button>
            )}

            {item.submission?.feedback && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                <strong>Trainer Feedback:</strong> {item.submission.feedback}
              </div>
            )}

            <div className="grid gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <input
                  value={notesById[item.id] ?? item.submission?.notes ?? ""}
                  onChange={(e) =>
                    setNotesById((prev) => ({
                      ...prev,
                      [item.id]: e.target.value,
                    }))
                  }
                  placeholder="Optional note for your trainer..."
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-5">
                <label className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 text-xs font-bold text-white hover:bg-[#B91C1C]">
                  {busyId === item.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileUp className="h-4 w-4" />
                  )}
                  <span>
                    {item.submission
                      ? kind === "activity"
                        ? "Replace Photo"
                        : "Replace File"
                      : kind === "activity"
                      ? "Upload Photo"
                      : "Submit File"}
                  </span>
                  <input
                    type="file"
                    accept={
                      kind === "activity"
                        ? "image/jpeg,image/png,image/webp"
                        : ".pdf,.docx,.zip,image/jpeg,image/png,image/webp"
                    }
                    className="hidden"
                    disabled={busyId === item.id}
                    onChange={(e) => handleUploadAndSubmit(item.id, e)}
                  />
                </label>

                {item.submission?.file_path && (
                  <button
                    type="button"
                    onClick={() =>
                      openPrivateFile("submissions", item.submission!.file_path)
                    }
                    className="h-11 rounded-xl border border-[var(--border)] px-3 text-xs font-bold"
                  >
                    My File
                  </button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
