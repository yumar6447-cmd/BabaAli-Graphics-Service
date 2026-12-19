"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { jsPDF } from "jspdf";
import {
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  IdCard,
  KeyRound,
  Loader2,
  Lock,
  MonitorSmartphone,
  ShieldCheck,
  User,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type {
  AchievementItem,
  AttendanceItem,
  LoginActivityItem,
  PaymentItem,
  Profile,
} from "@/lib/types";

export interface EnrolledCourseSummary {
  course_title: string;
  section_name: string | null;
  progress_percent: number;
  status: string;
}

export interface GradeReportRow {
  label: string;
  score: string;
  status: string;
}

interface ProfileManagerProps {
  portalName: string;
  initialProfile: Profile;
  loginActivity: LoginActivityItem[];
  policyText: string;
  policyVersion: string;
  enrolledCourses: EnrolledCourseSummary[];
  grades: GradeReportRow[];
  attendance: AttendanceItem[];
  payments: PaymentItem[];
  achievements: AchievementItem[];
  idQrDataUrl: string;
}

export function ProfileManager({
  portalName,
  initialProfile,
  loginActivity,
  policyText,
  policyVersion,
  enrolledCourses,
  grades,
  attendance,
  payments,
  achievements,
  idQrDataUrl,
}: ProfileManagerProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialProfile.full_name);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [address, setAddress] = useState(initialProfile.address);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialProfile.avatar_url
  );
  const [theme, setTheme] = useState<"light" | "dark" | "system">(
    initialProfile.theme
  );
  const [prefs, setPrefs] = useState(initialProfile.notification_prefs);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setMessage(null);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("bucket", "avatars");
      fd.append("photoOnly", "true");
      fd.append("file", file);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upData = await upRes.json().catch(() => ({}));
      if (!upRes.ok) {
        setError(upData.error ?? "Avatar upload failed.");
        return;
      }
      const patchRes = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar_url: upData.url }),
      });
      if (!patchRes.ok) {
        setError("Could not save profile picture.");
        return;
      }
      setAvatarUrl(upData.url);
      setMessage("Profile picture updated!");
      router.refresh();
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    setSavingDetails(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          address,
          theme,
          notification_prefs: prefs,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to update profile.");
        return;
      }

      const prefersDark =
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      const shouldDark =
        theme === "dark" || (theme === "system" && prefersDark);
      document.documentElement.classList.toggle("dark", shouldDark);
      try {
        localStorage.setItem("bgsc-theme", theme);
      } catch {
        // ignore
      }

      setMessage("Profile and preferences saved.");
      router.refresh();
    } finally {
      setSavingDetails(false);
    }
  }

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    setSavingPassword(true);
    try {
      if (!supabase) {
        const res = await fetch("/api/auth/local", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "password", password: newPassword }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error ?? "Could not update password.");
          return;
        }
      } else {
        const { error: pwError } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (pwError) {
          setError(pwError.message);
          return;
        }
      }
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Password updated successfully.");
    } finally {
      setSavingPassword(false);
    }
  }

  function downloadFullReportPdf() {
    const doc = new jsPDF();
    doc.setFillColor(15, 45, 107);
    doc.rect(0, 0, 210, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.text(portalName, 14, 14);
    doc.setFontSize(10);
    doc.text(
      `Student Academic & Payment Report · ${fullName || initialProfile.email} (${
        initialProfile.student_code ?? "N/A"
      })`,
      14,
      22
    );

    doc.setTextColor(15, 23, 42);
    let y = 40;

    const addSection = (heading: string, lines: string[]) => {
      if (y > 260) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(12);
      doc.setTextColor(220, 38, 38);
      doc.text(heading, 14, y);
      y += 7;
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      if (lines.length === 0) {
        doc.text("None recorded yet.", 14, y);
        y += 8;
        return;
      }
      for (const line of lines) {
        if (y > 275) {
          doc.addPage();
          y = 20;
        }
        doc.text(line, 14, y);
        y += 6;
      }
      y += 5;
    };

    addSection(
      "Enrolled Courses",
      enrolledCourses.map(
        (c) =>
          `${c.course_title} (${c.section_name ?? "General"}) — ${c.progress_percent}% (${c.status})`
      )
    );
    addSection(
      "Grades & Assessments",
      grades.map((g) => `${g.label}: ${g.score} [${g.status}]`)
    );
    addSection(
      "Attendance",
      attendance.map((a) => `${a.session_date}: ${a.status.toUpperCase()}`)
    );
    addSection(
      "Payments",
      payments.map(
        (p) =>
          `${p.reference} — NGN ${p.amount_ngn.toLocaleString("en-NG")} [${p.status.toUpperCase()}] ${
            p.receipt_number ? `Receipt: ${p.receipt_number}` : ""
          }`
      )
    );

    doc.save(`bgsc-report-${initialProfile.student_code ?? "student"}.pdf`);
  }

  function downloadIdCardPdf() {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [86, 54] });
    doc.setFillColor(15, 45, 107);
    doc.rect(0, 0, 86, 15, "F");
    doc.setFillColor(220, 38, 38);
    doc.rect(0, 15, 86, 1.5, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8.5);
    doc.text(portalName, 4, 7);
    doc.setFontSize(6.5);
    doc.text("OFFICIAL STUDENT ID CARD", 4, 12);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.5);
    doc.text(fullName || initialProfile.email, 4, 24);
    doc.setFontSize(7.5);
    doc.text(`ID: ${initialProfile.student_code ?? "N/A"}`, 4, 30);
    doc.text(`Role: ${initialProfile.role.toUpperCase()}`, 4, 35);
    doc.text(`Phone: ${phone || "N/A"}`, 4, 40);
    doc.text(
      `Classes: ${enrolledCourses.map((c) => c.course_title).slice(0, 2).join(", ") || "Registered"}`,
      4,
      46
    );

    if (idQrDataUrl) {
      doc.addImage(idQrDataUrl, "PNG", 62, 22, 20, 20);
    }

    doc.save(`bgsc-id-card-${initialProfile.student_code ?? "student"}.pdf`);
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-[#B91C1C] dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Student ID Card + Profile Picture */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#DC2626]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Profile Picture
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt="Profile avatar"
                className="h-20 w-20 rounded-2xl border border-[var(--border)] object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#1D4ED8] text-2xl font-extrabold text-white">
                {(fullName || initialProfile.email || "B").slice(0, 1).toUpperCase()}
              </div>
            )}

            <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white hover:bg-[#1E40AF]">
              {uploadingAvatar ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              <span>Upload / Change Photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploadingAvatar}
                onChange={handleAvatarUpload}
              />
            </label>
          </div>
          <p className="text-xs text-slate-500">
            JPG, PNG, or WEBP up to 2 MB.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IdCard className="h-5 w-5 text-[#1D4ED8]" />
              <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                Digital Student ID Card
              </h2>
            </div>
            <button
              type="button"
              onClick={downloadIdCardPdf}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 text-xs font-bold text-white hover:bg-[#B91C1C]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download ID (PDF)</span>
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-br from-[#0F2D6B] to-[#1D4ED8] p-5 text-white shadow">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-300">
                  {portalName}
                </p>
                <p className="text-lg font-extrabold">
                  {fullName || initialProfile.email}
                </p>
                <p className="font-mono text-xs text-blue-200">
                  {initialProfile.student_code ?? "BGSC-MEMBER"}
                </p>
                <p className="text-xs text-blue-100">
                  Role: {initialProfile.role.toUpperCase()}
                </p>
              </div>
              {idQrDataUrl && (
                <div className="rounded-xl bg-white p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={idQrDataUrl}
                    alt="Student ID QR"
                    className="h-16 w-16"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* User Details & Miscellaneous */}
      <form
        onSubmit={saveDetails}
        className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-2.5">
            <User className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              User Details &amp; Preferences
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Lock className="h-3 w-3 text-[#DC2626]" />
              Role: {initialProfile.role.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="p_full_name"
              className="mb-1.5 block text-sm font-semibold"
            >
              Full Name
            </label>
            <input
              id="p_full_name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="p_email"
              className="mb-1.5 block text-sm font-semibold"
            >
              Email (Verified Account)
            </label>
            <input
              id="p_email"
              type="email"
              value={initialProfile.email}
              disabled
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm opacity-75"
            />
          </div>

          <div>
            <label
              htmlFor="p_phone"
              className="mb-1.5 block text-sm font-semibold"
            >
              Phone Number
            </label>
            <input
              id="p_phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="p_theme"
              className="mb-1.5 block text-sm font-semibold"
            >
              Portal Theme
            </label>
            <select
              id="p_theme"
              value={theme}
              onChange={(e) =>
                setTheme(e.target.value as "light" | "dark" | "system")
              }
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm"
            >
              <option value="light">Light (White, Blue &amp; Red)</option>
              <option value="dark">Dark Mode</option>
              <option value="system">Match Device Setting</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="p_address"
            className="mb-1.5 block text-sm font-semibold"
          >
            Address
          </label>
          <input
            id="p_address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, city, state"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm"
          />
        </div>

        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm font-bold text-[#0F2D6B] dark:text-white">
            Notification Settings
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={prefs.announcements}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, announcements: e.target.checked }))
                }
                className="h-4 w-4 rounded text-[#1D4ED8]"
              />
              <span>Announcements</span>
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={prefs.deadlines}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, deadlines: e.target.checked }))
                }
                className="h-4 w-4 rounded text-[#1D4ED8]"
              />
              <span>Class Deadlines</span>
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={prefs.email}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, email: e.target.checked }))
                }
                className="h-4 w-4 rounded text-[#1D4ED8]"
              />
              <span>Email Alerts</span>
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingDetails}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
        >
          {savingDetails && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Save Profile &amp; Preferences</span>
        </button>
      </form>

      {/* Course Details & Achievements */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Course Details ({enrolledCourses.length})
            </h2>
          </div>
          {enrolledCourses.length === 0 ? (
            <p className="text-sm text-slate-500">Not enrolled in any class yet.</p>
          ) : (
            <div className="space-y-3">
              {enrolledCourses.map((c, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1.5"
                >
                  <div className="flex justify-between text-sm font-bold">
                    <span>{c.course_title}</span>
                    <span className="text-[#1D4ED8]">{c.progress_percent}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#1D4ED8]"
                      style={{ width: `${c.progress_percent}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Section: {c.section_name ?? "General"} · Status: {c.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#DC2626]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Achievements &amp; Skill Badges
            </h2>
          </div>
          {achievements.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-slate-600 dark:text-slate-300">
              Complete practical activities, assessments, and assignments to
              unlock skill badges!
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {achievements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
                >
                  <p className="font-extrabold">{a.title}</p>
                  <p className="mt-0.5">{a.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reports with PDF Download */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Reports (Grades, Attendance &amp; Payments)
            </h2>
            <p className="text-xs text-slate-500">
              Read-only academic and payment records.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadFullReportPdf}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white hover:bg-[#1E40AF]"
          >
            <Download className="h-4 w-4" />
            <span>Download Full Report (PDF)</span>
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 text-sm">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">
              Graded Items
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
              {grades.length}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">
              Attendance Logs
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
              {attendance.length}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">
              Payments Recorded
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
              {payments.length}
            </p>
          </div>
        </div>
      </div>

      {/* Password Update */}
      <form
        onSubmit={updatePassword}
        className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3">
          <KeyRound className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Change Password
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="new_pw"
              className="mb-1.5 block text-sm font-semibold"
            >
              New Password
            </label>
            <input
              id="new_pw"
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="confirm_pw"
              className="mb-1.5 block text-sm font-semibold"
            >
              Confirm Password
            </label>
            <input
              id="confirm_pw"
              type="password"
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPassword}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-bold text-white hover:bg-[#1E40AF] disabled:opacity-60"
        >
          {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Update Password</span>
        </button>
      </form>

      {/* Privacy & Policies */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Privacy &amp; Policies
            </h2>
          </div>
          <span className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {initialProfile.privacy_accepted_at
              ? `Accepted (v${initialProfile.privacy_version ?? policyVersion})`
              : "Pending"}
          </span>
        </div>
        <div className="max-h-48 overflow-y-auto whitespace-pre-line rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {policyText}
        </div>
      </div>

      {/* Login Activity (Read-only) */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <MonitorSmartphone className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Login Activity
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Lock className="h-3.5 w-3.5 text-[#DC2626]" />
            Read-only security log
          </span>
        </div>

        {loginActivity.length === 0 ? (
          <p className="text-sm text-slate-500">
            No login events recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Date &amp; Time</th>
                  <th className="py-2 pr-4">Device</th>
                  <th className="py-2">OS / Browser</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {loginActivity.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 whitespace-nowrap font-mono text-xs">
                      {new Date(item.logged_in_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-medium">
                      {item.device_label}
                    </td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {item.os} · {item.browser}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
