import { Suspense } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { StaffClassworkClient } from "@/components/StaffClassworkClient";
import { loadStaffClassworkData } from "@/lib/staff-data";

async function TrainerContent() {
  const [ctx, settings] = await Promise.all([
    requireRole(["trainer", "admin"], "/trainer"),
    getPublicSiteSettings(),
  ]);

  const data = await loadStaffClassworkData(
    ctx.userId,
    ctx.profile.role === "admin" ? "admin" : "trainer"
  );

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-6 animate-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase text-amber-900">
              <Lock className="h-3 w-3" />
              Scoped Staff Access
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
              Trainer Console
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {ctx.profile.role === "admin"
                ? "Viewing all courses as Administrator."
                : "Manage Class Activities, Assessments, Assignments & grading strictly for your assigned courses."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/trainer/academics"
              className="inline-flex h-11 items-center rounded-xl border border-[#1D4ED8] px-4 text-sm font-bold text-[#1D4ED8] hover:bg-blue-50"
            >
              Lessons, Sections &amp; Attendance
            </Link>
            {ctx.profile.role === "admin" && (
              <Link
                href="/admin/users"
                className="inline-flex h-11 items-center rounded-xl bg-[#1D4ED8] px-4 text-sm font-bold text-white hover:bg-[#1E40AF]"
              >
                Assign Trainer Courses
              </Link>
            )}
          </div>
        </div>

        <StaffClassworkClient {...data} />
      </div>
    </PortalShell>
  );
}

export default function TrainerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading trainer console...
        </div>
      }
    >
      <TrainerContent />
    </Suspense>
  );
}
