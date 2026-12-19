import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { AdminUsersClient } from "@/components/AdminUsersClient";
import type { AdminActivityLogItem, CourseItem, Profile } from "@/lib/types";

async function AdminUsersContent() {
  const [ctx, settings] = await Promise.all([
    requireRole(["admin"], "/admin/users"),
    getPublicSiteSettings(),
  ]);

  const admin = await createPrivilegedSupabaseClient();

  let users: Profile[] = [];
  let assignments: { trainer_id: string; course_id: string }[] = [];
  let courses: CourseItem[] = [];
  let logs: AdminActivityLogItem[] = [];

  if (admin) {
    const [uRes, aRes, cRes, lRes] = await Promise.all([
      admin
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      admin.from("trainer_courses").select("trainer_id, course_id"),
      admin.from("courses").select("*").order("sort_order", { ascending: true }),
      admin
        .from("admin_activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    users = (uRes.data ?? []) as Profile[];
    assignments = (aRes.data ?? []) as {
      trainer_id: string;
      course_id: string;
    }[];
    courses = (cRes.data ?? []) as CourseItem[];
    logs = (lRes.data ?? []) as AdminActivityLogItem[];
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Administrator Control
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Users, Trainers &amp; Role Security
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Create Trainer accounts, assign them to specific classes, and audit
            role changes.
          </p>
        </div>

        <AdminUsersClient
          currentAdminId={ctx.userId}
          initialUsers={users}
          initialAssignments={assignments}
          courses={courses}
          logs={logs}
        />
      </div>
    </PortalShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading Admin Users Console...
        </div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}
