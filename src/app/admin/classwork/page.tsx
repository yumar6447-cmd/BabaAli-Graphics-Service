import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getPublicSiteSettings } from "@/lib/site-data";
import { loadStaffClassworkData } from "@/lib/staff-data";
import { PortalShell } from "@/components/PortalShell";
import { StaffClassworkClient } from "@/components/StaffClassworkClient";

async function AdminClassworkContent() {
  const [ctx, settings] = await Promise.all([
    requireRole(["admin"], "/admin/classwork"),
    getPublicSiteSettings(),
  ]);

  const data = await loadStaffClassworkData(ctx.userId, "admin");

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Admin Studio
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Class Activities, Assessments &amp; Assignments
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Create, publish, hide, delete, and grade practical work, quizzes, and
            file assignments across all classes.
          </p>
        </div>

        <StaffClassworkClient {...data} />
      </div>
    </PortalShell>
  );
}

export default function AdminClassworkPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading Classwork Studio...
        </div>
      }
    >
      <AdminClassworkContent />
    </Suspense>
  );
}
