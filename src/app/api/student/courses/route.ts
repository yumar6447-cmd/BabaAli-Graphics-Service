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

  if (action === "enroll") {
    const courseId = String(body.course_id ?? "");
    const sectionId = body.section_id ? String(body.section_id) : null;
    if (!courseId) {
      return NextResponse.json(
        { error: "course_id is required." },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("enrollments").upsert(
      {
        student_id: ctx.userId,
        course_id: courseId,
        section_id: sectionId,
        status: "active",
        progress_percent: 0,
      },
      { onConflict: "student_id,course_id" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "engage_post") {
    const courseId = String(body.course_id ?? "");
    const title = String(body.title ?? "").trim();
    const text = String(body.body ?? "").trim();
    const requestedType = String(body.post_type ?? "discussion");

    // Students may only post discussions or questions; announcements are staff-only
    const postType =
      ctx.profile.role === "admin" || ctx.profile.role === "trainer"
        ? requestedType === "announcement"
          ? "announcement"
          : requestedType === "question"
          ? "question"
          : "discussion"
        : requestedType === "question"
        ? "question"
        : "discussion";

    if (!courseId || !title || !text) {
      return NextResponse.json(
        { error: "Course, title, and message are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("engage_posts")
      .insert({
        course_id: courseId,
        author_id: ctx.userId,
        post_type: postType,
        title,
        body: text,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ post: data });
  }

  if (action === "engage_reply") {
    const postId = String(body.post_id ?? "");
    const text = String(body.body ?? "").trim();
    if (!postId || !text) {
      return NextResponse.json(
        { error: "Post and reply text are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("engage_replies")
      .insert({
        post_id: postId,
        author_id: ctx.userId,
        body: text,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ reply: data });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
