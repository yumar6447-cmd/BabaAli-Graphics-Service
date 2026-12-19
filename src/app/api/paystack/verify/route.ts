import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { getServerEnv } from "@/lib/env.server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { paystackSecretKey, isPaystackConfigured } = getServerEnv();
  const admin = createAdminSupabaseClient();

  if (!isPaystackConfigured || !admin) {
    return NextResponse.json(
      { error: "Paystack or service role key not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    reference?: string;
  };
  const reference = body.reference?.trim() ?? "";
  if (!reference) {
    return NextResponse.json(
      { error: "reference is required." },
      { status: 400 }
    );
  }

  // Ensure payment belongs to the requesting student (unless admin)
  const { data: existing } = await admin
    .from("payments")
    .select("*")
    .eq("reference", reference)
    .single();

  if (!existing) {
    return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  }
  if (existing.student_id !== ctx.userId && ctx.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const verifyRes = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${paystackSecretKey}`,
      },
    }
  );

  const verifyData = (await verifyRes.json().catch(() => ({}))) as {
    status?: boolean;
    message?: string;
    data?: {
      status?: string;
      amount?: number;
      currency?: string;
      channel?: string;
      paid_at?: string;
    };
  };

  if (!verifyRes.ok || !verifyData.status || !verifyData.data) {
    return NextResponse.json(
      { error: verifyData.message ?? "Verification failed." },
      { status: 400 }
    );
  }

  const expectedKobo = existing.amount_ngn * 100;
  const paidSuccess =
    verifyData.data.status === "success" &&
    (verifyData.data.amount ?? 0) >= expectedKobo;

  const receiptNumber =
    existing.receipt_number ??
    (paidSuccess
      ? `BGSC-RCPT-${new Date().getFullYear()}-${Math.random()
          .toString(36)
          .slice(2, 8)
          .toUpperCase()}`
      : null);

  const { data: updated, error: updErr } = await admin
    .from("payments")
    .update({
      status: paidSuccess ? "success" : "failed",
      receipt_number: receiptNumber,
      channel: verifyData.data.channel ?? null,
      paid_at: verifyData.data.paid_at ?? new Date().toISOString(),
      gateway_response: verifyData.data,
    })
    .eq("id", existing.id)
    .select("*")
    .single();

  if (updErr) {
    return NextResponse.json({ error: updErr.message }, { status: 400 });
  }

  if (paidSuccess && existing.course_id) {
    await admin.from("enrollments").upsert(
      {
        student_id: existing.student_id,
        course_id: existing.course_id,
        status: "active",
      },
      { onConflict: "student_id,course_id" }
    );

    await admin.from("notifications").insert({
      user_id: existing.student_id,
      title: "Payment Verified & Receipt Ready",
      body: `Receipt ${receiptNumber} for ₦${existing.amount_ngn.toLocaleString(
        "en-NG"
      )} is available.`,
      link: "/portal/payments",
    });
  }

  return NextResponse.json({ payment: updated });
}
