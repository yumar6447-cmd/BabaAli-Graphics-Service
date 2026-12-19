import { Suspense } from "react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { StudentPaymentsClient } from "@/components/StudentPaymentsClient";
import type { CourseItem, PaymentItem } from "@/lib/types";

async function PaymentsContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ reference?: string; trxref?: string }>;
}) {
  const [ctx, settings, supabase, params] = await Promise.all([
    requireAuth("/portal/payments"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
    searchParamsPromise,
  ]);

  let courses: CourseItem[] = [];
  let payments: PaymentItem[] = [];

  if (supabase) {
    const [cRes, pRes] = await Promise.all([
      supabase
        .from("courses")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("payments")
        .select("*")
        .eq("student_id", ctx.userId)
        .order("created_at", { ascending: false }),
    ]);
    courses = (cRes.data ?? []) as CourseItem[];
    payments = (pRes.data ?? []) as PaymentItem[];
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Tuition &amp; Receipts
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Payments
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Pay class fees securely via Paystack (Test Mode) and download
            verified PDF receipts.
          </p>
        </div>

        <StudentPaymentsClient
          portalName={settings.portal_name}
          studentName={ctx.profile.full_name || ctx.email}
          studentCode={ctx.profile.student_code}
          courses={courses}
          payments={payments}
          callbackReference={params.reference ?? params.trxref}
        />
      </div>
    </PortalShell>
  );
}

export default function PaymentsPage(props: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading payments...
        </div>
      }
    >
      <PaymentsContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
