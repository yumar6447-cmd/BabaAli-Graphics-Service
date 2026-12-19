import { Suspense } from "react";
import QRCode from "qrcode";
import { requireAuth } from "@/lib/auth";
import { getPublicEnv } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import {
  StudentCertificatesClient,
  type StudentCertificateRow,
} from "@/components/StudentCertificatesClient";

async function CertificatesContent() {
  const [ctx, settings, supabase] = await Promise.all([
    requireAuth("/portal/certificates"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  const { appUrl } = getPublicEnv();
  const rows: StudentCertificateRow[] = [];

  if (supabase) {
    const [{ data: certs }, { data: courses }] = await Promise.all([
      supabase
        .from("certificates")
        .select("*")
        .eq("student_id", ctx.userId)
        .order("issued_at", { ascending: false }),
      supabase.from("courses").select("id, title"),
    ]);

    const courseMap = new Map((courses ?? []).map((c) => [c.id, c.title]));

    for (const c of certs ?? []) {
      const verifyUrl = `${appUrl}/verify/${c.certificate_number}`;
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        width: 160,
        margin: 1,
      }).catch(() => "");

      rows.push({
        id: c.id,
        certificate_number: c.certificate_number,
        course_title: courseMap.get(c.course_id) ?? "Training Class",
        file_url: c.file_url,
        file_type: c.file_type,
        file_name: c.file_name,
        issued_at: c.issued_at,
        notes: c.notes,
        is_revoked: c.is_revoked,
        qr_data_url: qrDataUrl,
      });
    }
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Credentials &amp; QR Verification
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            My Certificates
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            View or download your PDF/image certificates and share the QR code
            for public verification.
          </p>
        </div>
        <StudentCertificatesClient certificates={rows} />
      </div>
    </PortalShell>
  );
}

export default function CertificatesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading certificates...
        </div>
      }
    >
      <CertificatesContent />
    </Suspense>
  );
}
