import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env.server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const { paystackSecretKey } = getServerEnv();
  const admin = createAdminSupabaseClient();
  if (!paystackSecretKey || !admin) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  const hash = crypto
    .createHmac("sha512", paystackSecretKey)
    .update(rawBody)
    .digest("hex");

  if (!signature || hash !== signature) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as {
    event?: string;
    data?: {
      reference?: string;
      status?: string;
      amount?: number;
      channel?: string;
      paid_at?: string;
    };
  };

  if (payload.event === "charge.success" && payload.data?.reference) {
    const { data: existing } = await admin
      .from("payments")
      .select("*")
      .eq("reference", payload.data.reference)
      .single();

    if (existing && (payload.data.amount ?? 0) >= existing.amount_ngn * 100) {
      const receiptNumber =
        existing.receipt_number ??
        `BGSC-RCPT-${new Date().getFullYear()}-${Math.random()
          .toString(36)
          .slice(2, 8)
          .toUpperCase()}`;

      await admin
        .from("payments")
        .update({
          status: "success",
          receipt_number: receiptNumber,
          channel: payload.data.channel ?? null,
          paid_at: payload.data.paid_at ?? new Date().toISOString(),
          gateway_response: payload.data,
        })
        .eq("id", existing.id);
    }
  }

  return NextResponse.json({ received: true });
}
