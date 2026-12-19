"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Shield,
  UserPlus,
  Users,
} from "lucide-react";
import type {
  AdminActivityLogItem,
  CourseItem,
  Profile,
  UserRole,
} from "@/lib/types";

interface AssignmentRow {
  trainer_id: string;
  course_id: string;
}

interface AdminUsersClientProps {
  currentAdminId: string;
  initialUsers: Profile[];
  initialAssignments: AssignmentRow[];
  courses: CourseItem[];
  logs: AdminActivityLogItem[];
}

export function AdminUsersClient({
  currentAdminId,
  initialUsers,
  initialAssignments,
  courses,
  logs,
}: AdminUsersClientProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("trainer");
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editCourseIds, setEditCourseIds] = useState<string[]>([]);

  function toggleCourse(list: string[], id: string, setter: (v: string[]) => void) {
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
    } else {
      setter([...list, id]);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          password,
          role,
          course_ids: role === "trainer" ? selectedCourses : [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to create user.");
        return;
      }

      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setSelectedCourses([]);
      setFeedback(`Created ${role} account successfully.`);
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  async function updateRole(userId: string, newRole: UserRole) {
    setSavingUserId(userId);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, role: newRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not update role.");
        return;
      }
      setFeedback("User role updated.");
      router.refresh();
    } finally {
      setSavingUserId(null);
    }
  }

  async function toggleActive(userId: string, nextActive: boolean) {
    setSavingUserId(userId);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, is_active: nextActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not update user status.");
        return;
      }
      setFeedback("Account status updated.");
      router.refresh();
    } finally {
      setSavingUserId(null);
    }
  }

  function startEditTrainerCourses(userId: string) {
    const current = initialAssignments
      .filter((a) => a.trainer_id === userId)
      .map((a) => a.course_id);
    setEditingUserId(userId);
    setEditCourseIds(current);
  }

  async function saveTrainerCourses(userId: string) {
    setSavingUserId(userId);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, course_ids: editCourseIds }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save course assignments.");
        return;
      }
      setEditingUserId(null);
      setFeedback("Trainer course assignments updated.");
      router.refresh();
    } finally {
      setSavingUserId(null);
    }
  }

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

      {/* Create Trainer / User Form */}
      <form
        onSubmit={handleCreateUser}
        className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
          <UserPlus className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Create Trainer, Student, or Admin Account
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="new_name"
              className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300"
            >
              Full Name
            </label>
            <input
              id="new_name"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Sample Trainer"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="new_email"
              className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300"
            >
              Email
            </label>
            <input
              id="new_email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="trainer@example.com"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="new_pw"
              className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300"
            >
              Temporary Password
            </label>
            <input
              id="new_pw"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="new_phone"
              className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300"
            >
              Phone (Optional)
            </label>
            <input
              id="new_phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="new_role"
              className="mb-1 block text-xs font-bold uppercase text-slate-600 dark:text-slate-300"
            >
              Role
            </label>
            <select
              id="new_role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
            >
              <option value="trainer">Trainer (Assigned Courses Only)</option>
              <option value="student">Student</option>
              <option value="admin">Admin (Full Control)</option>
            </select>
          </div>
        </div>

        {role === "trainer" && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="mb-2 text-xs font-bold uppercase text-[#1D4ED8] dark:text-blue-300">
              Assign Courses to Trainer
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {courses.map((c) => (
                <label
                  key={c.id}
                  className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs font-semibold"
                >
                  <input
                    type="checkbox"
                    checked={selectedCourses.includes(c.id)}
                    onChange={() =>
                      toggleCourse(selectedCourses, c.id, setSelectedCourses)
                    }
                    className="h-4 w-4 rounded text-[#1D4ED8]"
                  />
                  <span className="truncate">{c.title}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={creating}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
        >
          {creating && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Create Account</span>
        </button>
      </form>

      {/* Existing Users Table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
          <Users className="h-5 w-5 text-[#1D4ED8]" />
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Portal Users ({initialUsers.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">User</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Assigned Courses</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {initialUsers.map((u) => {
                const userCourseIds = initialAssignments
                  .filter((a) => a.trainer_id === u.id)
                  .map((a) => a.course_id);
                const userCourseNames = courses
                  .filter((c) => userCourseIds.includes(c.id))
                  .map((c) => c.title);

                return (
                  <tr key={u.id} className="align-top">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-[#0F2D6B] dark:text-white">
                        {u.full_name || "Unnamed User"}
                      </p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                      {u.student_code && (
                        <p className="font-mono text-[11px] text-[#1D4ED8] dark:text-blue-300">
                          {u.student_code}
                        </p>
                      )}
                    </td>

                    <td className="py-3 pr-4">
                      <select
                        value={u.role}
                        disabled={
                          savingUserId === u.id || u.id === currentAdminId
                        }
                        onChange={(e) =>
                          updateRole(u.id, e.target.value as UserRole)
                        }
                        aria-label={`Role for ${u.email}`}
                        className="h-10 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 text-xs font-bold uppercase"
                      >
                        <option value="student">Student</option>
                        <option value="trainer">Trainer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>

                    <td className="py-3 pr-4">
                      {u.role !== "trainer" ? (
                        <span className="text-xs text-slate-400">
                          {u.role === "admin" ? "All courses" : "Enrolled only"}
                        </span>
                      ) : editingUserId === u.id ? (
                        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {courses.map((c) => (
                              <label
                                key={c.id}
                                className="flex items-center gap-1.5 text-xs"
                              >
                                <input
                                  type="checkbox"
                                  checked={editCourseIds.includes(c.id)}
                                  onChange={() =>
                                    toggleCourse(
                                      editCourseIds,
                                      c.id,
                                      setEditCourseIds
                                    )
                                  }
                                />
                                <span>{c.title}</span>
                              </label>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => saveTrainerCourses(u.id)}
                              className="rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUserId(null)}
                              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {userCourseNames.length > 0
                              ? userCourseNames.join(", ")
                              : "None assigned"}
                          </p>
                          <button
                            type="button"
                            onClick={() => startEditTrainerCourses(u.id)}
                            className="text-xs font-bold text-[#1D4ED8] hover:underline dark:text-blue-400"
                          >
                            Edit Assigned Courses
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="py-3">
                      <button
                        type="button"
                        disabled={
                          savingUserId === u.id || u.id === currentAdminId
                        }
                        onClick={() => toggleActive(u.id, !u.is_active)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                          u.is_active
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-red-50 text-[#DC2626] dark:bg-red-950/60 dark:text-red-300"
                        } disabled:opacity-50`}
                      >
                        {u.is_active ? "Active" : "Suspended"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Activity Log */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
          <Shield className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Admin Activity Log
          </h2>
        </div>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">No admin actions logged yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--border)] text-xs">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <span className="font-semibold text-[#0F2D6B] dark:text-white">
                  {log.action} · {log.target_type}
                </span>
                <span className="font-mono text-slate-500">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
