import { Suspense } from "react";
import Link from "next/link";
import { Award, CheckCircle2, XCircle } from "lucide-react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { getPublicSiteSettings } from "@/lib/site-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

async function VerifyInner({
  paramsPromise,
}: {
  paramsPromise: Promise<{ code: string }>;
}) {
  const [{ code }, settings] = await Promise.all([
    paramsPromise,
    getPublicSiteSettings(),
  ]);

  const admin = createAdminSupabaseClient();
  const publicClient = createPublicSupabaseClient();
  let record: {
    certificate_number: string;
    student_name: string;
    course_title: string;
    issued_at: string;
    is_revoked: boolean;
    notes: string;
  } | null = null;

  if (admin) {
    const { data: cert } = await admin
      .from("certificates")
      .select("certificate_number, student_id, course_id, issued_at, is_revoked, notes")
      .eq("certificate_number", code)
      .maybeSingle();

    if (cert) {
      const [{ data: stu }, { data: course }] = await Promise.all([
        admin
          .from("profiles")
          .select("full_name")
          .eq("id", cert.student_id)
          .single(),
        admin
          .from("courses")
          .select("title")
          .eq("id", cert.course_id)
          .single(),
      ]);

      record = {
        certificate_number: cert.certificate_number,
        student_name: stu?.full_name || "Registered Student",
        course_title: course?.title || "BabaAli Training Class",
        issued_at: cert.issued_at,
        is_revoked: cert.is_revoked,
        notes: cert.notes,
      };
    }
  } else if (publicClient) {
    const { data: rpcRows } = await publicClient.rpc("verify_certificate", {
      cert_code: code,
    });
    const first = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
    if (first) {
      record = first as typeof record;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)]">
      <SiteHeader
        portalName={settings.portal_name}
        primaryPhone={settings.phones[0] ?? "09121638807"}
        logoUrl={settings.logo_url}
        navLinks={settings.nav_links}
      />

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1D4ED8]">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
                Official Certificate Verification
              </p>
              <h1 className="text-xl font-extrabold text-[#0F2D6B] dark:text-white">
                {settings.portal_name}
              </h1>
            </div>
          </div>

          {!record ? (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-[#B91C1C]">
              <div className="flex items-center gap-2 font-bold">
                <XCircle className="h-5 w-5" />
                <span>Certificate Not Found</span>
              </div>
              <p className="mt-1">
                No valid certificate matches code{" "}
                <strong className="font-mono">{code}</strong>.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <div
                className={`flex items-center gap-2 rounded-xl p-3 text-sm font-bold ${
                  record.is_revoked
                    ? "bg-red-50 text-[#DC2626]"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {record.is_revoked ? (
                  <XCircle className="h-5 w-5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )}
                <span>
                  {record.is_revoked
                    ? "This certificate has been revoked."
                    : "Authentic & Verified Certificate"}
                </span>
              </div>

              <dl className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Certificate No:</dt>
                  <dd className="font-mono font-bold text-[#1D4ED8]">
                    {record.certificate_number}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Recipient:</dt>
                  <dd className="font-bold">{record.student_name}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Class:</dt>
                  <dd className="font-bold">{record.course_title}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Issued Date:</dt>
                  <dd>{new Date(record.issued_at).toLocaleDateString()}</dd>
                </div>
              </dl>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-xs font-bold text-[#1D4ED8] hover:underline"
            >
              Return to {settings.portal_name} →
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}

export default function VerifyCertificatePage(props: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--surface)]" />}>
      <VerifyInner paramsPromise={props.params} />
    </Suspense>
  );
}
