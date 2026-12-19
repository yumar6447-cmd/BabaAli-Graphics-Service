import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { paystackSecretKey, isPaystackConfigured } = getServerEnv();
  const { appUrl } = getPublicEnv();
  const admin = createAdminSupabaseClient();

  if (!isPaystackConfigured || !admin) {
    return NextResponse.json(
      {
        error:
          "Paystack test mode keys (PAYSTACK_SECRET_KEY) or Supabase service role key are not configured in .env.local.",
      },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    course_id?: string;
  };

  if (!body.course_id) {
    return NextResponse.json(
      { error: "course_id is required." },
      { status: 400 }
    );
  }

  const { data: course } = await admin
    .from("courses")
    .select("id, title, sample_fee_ngn")
    .eq("id", body.course_id)
    .single();

  if (!course || course.sample_fee_ngn <= 0) {
    return NextResponse.json(
      { error: "Course or fee amount not found." },
      { status: 404 }
    );
  }

  const reference = `BGSC-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;

  // Record pending payment server-side first
  const { error: insertErr } = await admin.from("payments").insert({
    user_id: ctx.userId,
    student_id: ctx.userId,
    course_id: course.id,
    payable_type: "training",
    payable_id: course.id,
    customer_name: ctx.profile.full_name || ctx.email,
    customer_email: ctx.email,
    reference,
    amount_ngn: course.sample_fee_ngn,
    amount_kobo: course.sample_fee_ngn * 100,
    currency: "NGN",
    status: "pending",
  });

  if (insertErr) {
    return NextResponse.json({ error: insertErr.message }, { status: 400 });
  }

  const initRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${paystackSecretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: ctx.email,
      amount: course.sample_fee_ngn * 100, // Kobo
      reference,
      currency: "NGN",
      callback_url: `${appUrl}/portal/payments?reference=${encodeURIComponent(
        reference
      )}`,
      metadata: {
        student_id: ctx.userId,
        course_id: course.id,
        course_title: course.title,
      },
    }),
  });

  const paystackData = (await initRes.json().catch(() => ({}))) as {
    status?: boolean;
    message?: string;
    data?: { authorization_url?: string; reference?: string };
  };

  if (!initRes.ok || !paystackData.status || !paystackData.data?.authorization_url) {
    return NextResponse.json(
      {
        error:
          paystackData.message ?? "Could not initialize Paystack transaction.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    authorization_url: paystackData.data.authorization_url,
    reference,
  });
}
