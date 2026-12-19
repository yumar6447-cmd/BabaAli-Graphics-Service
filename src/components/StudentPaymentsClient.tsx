"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { jsPDF } from "jspdf";
import { CheckCircle2, CreditCard, Download, Loader2 } from "lucide-react";
import type { CourseItem, PaymentItem } from "@/lib/types";

interface StudentPaymentsClientProps {
  portalName: string;
  studentName: string;
  studentCode: string | null;
  courses: CourseItem[];
  payments: PaymentItem[];
  callbackReference?: string;
}

export function StudentPaymentsClient({
  portalName,
  studentName,
  studentCode,
  courses,
  payments,
  callbackReference,
}: StudentPaymentsClientProps) {
  const router = useRouter();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const selectedCourse = courses.find((c) => c.id === courseId);

  async function startPaystackCheckout() {
    if (!courseId) return;
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course_id: courseId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.authorization_url) {
        setErr(data.error ?? "Could not start Paystack checkout.");
        return;
      }
      window.location.href = data.authorization_url;
    } finally {
      setBusy(false);
    }
  }

  async function verifyReference(reference: string) {
    setVerifyingRef(reference);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/paystack/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error ?? "Verification failed.");
        return;
      }
      setMsg(
        `Payment verified (${data.payment.status}). Receipt: ${
          data.payment.receipt_number ?? "N/A"
        }`
      );
      router.refresh();
    } finally {
      setVerifyingRef(null);
    }
  }

  function downloadReceiptPdf(p: PaymentItem) {
    const courseName =
      courses.find((c) => c.id === p.course_id)?.title ?? "Training Class";
    const doc = new jsPDF();
    doc.setFillColor(15, 45, 107);
    doc.rect(0, 0, 210, 32, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text(portalName, 14, 15);
    doc.setFontSize(10);
    doc.text("Official Payment Receipt (Paystack Test Mode)", 14, 24);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    const lines = [
      `Receipt Number: ${p.receipt_number ?? "PENDING"}`,
      `Transaction Ref: ${p.reference}`,
      `Student: ${studentName} (${studentCode ?? "N/A"})`,
      `Course: ${courseName}`,
      `Amount Paid: NGN ${p.amount_ngn.toLocaleString("en-NG")}`,
      `Status: ${p.status.toUpperCase()}`,
      `Channel: ${p.channel ?? "Paystack"}`,
      `Date: ${new Date(p.paid_at ?? p.created_at).toLocaleString()}`,
    ];
    let y = 48;
    for (const line of lines) {
      doc.text(line, 14, y);
      y += 9;
    }

    doc.save(`receipt-${p.receipt_number ?? p.reference}.pdf`);
  }

  const courseName = (id: string | null) =>
    courses.find((c) => c.id === id)?.title ?? "Training Class";

  return (
    <div className="space-y-6">
      {callbackReference && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/40">
          <p className="text-sm font-semibold text-[#0F2D6B] dark:text-white">
            Returned from Paystack for reference{" "}
            <span className="font-mono">{callbackReference}</span>
          </p>
          <button
            type="button"
            disabled={verifyingRef === callbackReference}
            onClick={() => verifyReference(callbackReference)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white"
          >
            {verifyingRef === callbackReference && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            <span>Verify Payment Now</span>
          </button>
        </div>
      )}

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-[#B91C1C]">
          {err}
        </div>
      )}

      {/* Pay Course Fee */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-[#DC2626]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Pay Course Fee (Paystack Test Mode)
            </h2>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
            [SAMPLE] Test Mode Fees
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Select Training Class
            </label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} — [SAMPLE] ₦
                  {c.sample_fee_ngn.toLocaleString("en-NG")}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end sm:col-span-5">
            <button
              type="button"
              disabled={busy || !selectedCourse}
              onClick={startPaystackCheckout}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                Pay ₦
                {(selectedCourse?.sample_fee_ngn ?? 0).toLocaleString("en-NG")}{" "}
                via Paystack
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Payment History & Receipts */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
          My Payments &amp; Receipts ({payments.length})
        </h2>

        {payments.length === 0 ? (
          <p className="text-sm text-slate-500">No payments recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div>
                  <p className="font-bold text-[#0F2D6B] dark:text-white">
                    {courseName(p.course_id)} · ₦
                    {p.amount_ngn.toLocaleString("en-NG")}
                  </p>
                  <p className="font-mono text-xs text-slate-500">
                    Ref: {p.reference}
                    {p.receipt_number ? ` · Receipt: ${p.receipt_number}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase ${
                      p.status === "success"
                        ? "bg-emerald-50 text-emerald-700"
                        : p.status === "pending"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-red-100 text-[#DC2626]"
                    }`}
                  >
                    {p.status}
                  </span>

                  {p.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => verifyReference(p.reference)}
                      className="h-9 rounded-lg border border-[#1D4ED8] px-3 text-xs font-bold text-[#1D4ED8]"
                    >
                      Verify
                    </button>
                  )}

                  {p.status === "success" && (
                    <button
                      type="button"
                      onClick={() => downloadReceiptPdf(p)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 text-xs font-bold text-white"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>PDF Receipt</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
