"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  FileUp,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { ConfirmButton } from "./ConfirmButton";
import type { CertificateItem, CourseItem, Profile } from "@/lib/types";

interface AdminCertificatesClientProps {
  students: Profile[];
  courses: CourseItem[];
  certificates: CertificateItem[];
}

export function AdminCertificatesClient({
  students,
  courses,
  certificates,
}: AdminCertificatesClientProps) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [notes, setNotes] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{
    path: string;
    fileName: string;
    fileType: "pdf" | "image";
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelect(
    e: React.ChangeEvent<HTMLInputElement>,
    replaceCertId?: string
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("bucket", "certificates");
      fd.append("folder", studentId || "issued");
      fd.append("file", file);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }

      const fileType: "pdf" | "image" =
        file.type === "application/pdf" ? "pdf" : "image";

      if (replaceCertId) {
        const repRes = await fetch("/api/admin/certificates", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: replaceCertId,
            file_url: data.path,
            file_type: fileType,
            file_name: data.fileName,
          }),
        });
        if (!repRes.ok) {
          const repData = await repRes.json().catch(() => ({}));
          setError(repData.error ?? "Could not replace certificate file.");
          return;
        }
        setFeedback("Certificate file replaced.");
        router.refresh();
      } else {
        setUploadedFile({
          path: data.path,
          fileName: data.fileName,
          fileType,
        });
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadedFile || !studentId || !courseId) {
      setError("Please select a student, course, and upload a PDF or image.");
      return;
    }

    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: studentId,
          course_id: courseId,
          file_url: uploadedFile.path,
          file_type: uploadedFile.fileType,
          file_name: uploadedFile.fileName,
          notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to issue certificate.");
        return;
      }
      setUploadedFile(null);
      setNotes("");
      setFeedback(
        `Certificate ${data.certificate.certificate_number} issued and QR code activated.`
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function openCertFile(path: string) {
    const res = await fetch(
      `/api/files/signed-url?bucket=certificates&path=${encodeURIComponent(path)}`
    );
    const data = await res.json().catch(() => ({}));
    if (data.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } else {
      setError(data.error ?? "Could not open file.");
    }
  }

  async function toggleRevoke(cert: CertificateItem) {
    await fetch("/api/admin/certificates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cert.id, is_revoked: !cert.is_revoked }),
    });
    router.refresh();
  }

  async function deleteCert(id: string) {
    await fetch(`/api/admin/certificates?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setFeedback("Certificate removed.");
    router.refresh();
  }

  const studentLabel = (id: string) => {
    const s = students.find((u) => u.id === id);
    return s ? `${s.full_name || s.email} (${s.student_code ?? "No Code"})` : id;
  };
  const courseLabel = (id: string) =>
    courses.find((c) => c.id === id)?.title ?? id;

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-[#B91C1C] dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleIssue}
        className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
          <Award className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Upload &amp; Issue Certificate (PDF or Image)
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Select Student
            </label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name || s.email} ({s.student_code ?? s.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Select Course
            </label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Certificate File (PDF, PNG, JPG, WEBP · max 10MB)
            </label>
            <input
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp"
              onChange={(e) => handleFileSelect(e)}
              className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#1D4ED8]"
            />
            {uploading && (
              <p className="mt-1 text-xs font-semibold text-[#1D4ED8]">
                Uploading certificate...
              </p>
            )}
            {uploadedFile && (
              <p className="mt-1 text-xs font-bold text-emerald-700">
                Ready: {uploadedFile.fileName} ({uploadedFile.fileType.toUpperCase()})
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Notes / Distinction (Optional)
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Completed practical workshop with distinction"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploading || !uploadedFile}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileUp className="h-4 w-4" />
          )}
          <span>Issue Certificate &amp; Generate QR Code</span>
        </button>
      </form>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
          Issued Certificates ({certificates.length})
        </h2>

        {certificates.length === 0 ? (
          <p className="text-sm text-slate-500">
            No certificates uploaded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-[#1D4ED8] dark:text-blue-300">
                      {cert.certificate_number}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        cert.is_revoked
                          ? "bg-red-100 text-[#DC2626]"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {cert.is_revoked ? "Revoked" : "Valid"}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#0F2D6B] dark:text-white">
                    {studentLabel(cert.student_id)} — {courseLabel(cert.course_id)}
                  </p>
                  <p className="text-xs text-slate-500">
                    File: {cert.file_name} ({cert.file_type.toUpperCase()}) · Issued{" "}
                    {new Date(cert.issued_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCertFile(cert.file_url)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#1D4ED8] px-3 text-xs font-bold text-[#1D4ED8] hover:bg-blue-50"
                  >
                    <span>View File</span>
                  </button>

                  <Link
                    href={`/verify/${cert.certificate_number}`}
                    target="_blank"
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border)] px-3 text-xs font-bold hover:border-[#1D4ED8]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Verify Page</span>
                  </Link>

                  <label className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-bold hover:border-[#1D4ED8]">
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleFileSelect(e, cert.id)}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => toggleRevoke(cert)}
                    className="h-9 rounded-lg border border-amber-300 px-3 text-xs font-bold text-amber-800 hover:bg-amber-50"
                  >
                    {cert.is_revoked ? "Restore" : "Revoke"}
                  </button>

                  <ConfirmButton onConfirm={() => deleteCert(cert.id)} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
