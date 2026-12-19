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
  const kind = String(body.kind ?? "");

  if (kind === "activity") {
    const activityId = String(body.activity_id ?? "");
    const photoUrl = String(body.photo_url ?? "");
    const notes = String(body.notes ?? "");

    if (!activityId || !photoUrl) {
      return NextResponse.json(
        { error: "Activity and uploaded photo are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("activity_submissions")
      .upsert(
        {
          activity_id: activityId,
          student_id: ctx.userId,
          photo_url: photoUrl,
          notes,
          status: "submitted",
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "activity_id,student_id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ submission: data });
  }

  if (kind === "assignment") {
    const assignmentId = String(body.assignment_id ?? "");
    const fileUrl = String(body.file_url ?? "");
    const fileName = String(body.file_name ?? "submission");
    const notes = String(body.notes ?? "");

    if (!assignmentId || !fileUrl) {
      return NextResponse.json(
        { error: "Assignment and uploaded file are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("assignment_submissions")
      .upsert(
        {
          assignment_id: assignmentId,
          student_id: ctx.userId,
          file_url: fileUrl,
          file_name: fileName,
          notes,
          status: "submitted",
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "assignment_id,student_id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ submission: data });
  }

  return NextResponse.json({ error: "Invalid submission kind." }, { status: 400 });
}
