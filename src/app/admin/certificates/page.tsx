import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { AdminCertificatesClient } from "@/components/AdminCertificatesClient";
import type { CertificateItem, CourseItem, Profile } from "@/lib/types";

async function AdminCertificatesContent() {
  const [ctx, settings] = await Promise.all([
    requireRole(["admin"], "/admin/certificates"),
    getPublicSiteSettings(),
  ]);

  const admin = await createPrivilegedSupabaseClient();
  let students: Profile[] = [];
  let courses: CourseItem[] = [];
  let certificates: CertificateItem[] = [];

  if (admin) {
    const [sRes, cRes, certRes] = await Promise.all([
      admin.from("profiles").select("*").order("full_name", { ascending: true }),
      admin.from("courses").select("*").order("sort_order", { ascending: true }),
      admin
        .from("certificates")
        .select("*")
        .order("issued_at", { ascending: false }),
    ]);
    students = (sRes.data ?? []) as Profile[];
    courses = (cRes.data ?? []) as CourseItem[];
    certificates = (certRes.data ?? []) as CertificateItem[];
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Admin Studio
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Certificates &amp; QR Verification
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Upload, replace, revoke, or remove PDF/image certificates for any
            student and class.
          </p>
        </div>

        <AdminCertificatesClient
          students={students}
          courses={courses}
          certificates={certificates}
        />
      </div>
    </PortalShell>
  );
}

export default function AdminCertificatesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading Certificates Manager...
        </div>
      }
    >
      <AdminCertificatesContent />
    </Suspense>
  );
}
