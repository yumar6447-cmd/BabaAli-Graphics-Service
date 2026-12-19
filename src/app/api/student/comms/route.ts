import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;
  const action = String(body.action ?? "");

  if (action === "mark_notification_read") {
    const id = String(body.id ?? "");
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("user_id", ctx.userId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "mark_all_notifications_read") {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", ctx.userId)
      .eq("is_read", false);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "send_message") {
    const recipientId = String(body.recipient_id ?? "");
    const subject = String(body.subject ?? "").trim();
    const messageBody = String(body.body ?? "").trim();
    const courseId = body.course_id ? String(body.course_id) : null;

    if (!recipientId || !subject || !messageBody) {
      return NextResponse.json(
        { error: "Recipient, subject, and message are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("messages")
      .insert({
        sender_id: ctx.userId,
        recipient_id: recipientId,
        course_id: courseId,
        subject,
        body: messageBody,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ message: data });
  }

  if (action === "mark_message_read") {
    const id = String(body.id ?? "");
    const { error } = await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("id", id)
      .eq("recipient_id", ctx.userId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
