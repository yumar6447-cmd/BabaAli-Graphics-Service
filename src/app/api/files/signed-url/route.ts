import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import type { UploadBucket } from "@/lib/uploads";

export async function GET(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Storage service not configured." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket") as UploadBucket | null;
  const path = searchParams.get("path") ?? "";

  if (
    !bucket ||
    !["course-materials", "submissions", "certificates"].includes(bucket) ||
    !path ||
    path.includes("..")
  ) {
    return NextResponse.json({ error: "Invalid file request." }, { status: 400 });
  }

  // Enforce strict ownership / role checks before issuing signed URL
  if (ctx.profile.role !== "admin") {
    if (bucket === "certificates") {
      const { data: cert } = await admin
        .from("certificates")
        .select("id")
        .eq("student_id", ctx.userId)
        .eq("file_url", path)
        .maybeSingle();
      if (!cert) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else if (bucket === "submissions") {
      const ownerPrefix = `${ctx.userId}/`;
      if (!path.startsWith(ownerPrefix)) {
        // Trainers can view submissions only for courses they are assigned to
        if (ctx.profile.role !== "trainer") {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        const [{ data: actSub }, { data: asgSub }] = await Promise.all([
          admin
            .from("activity_submissions")
            .select("activities(course_id)")
            .eq("photo_url", path)
            .maybeSingle(),
          admin
            .from("assignment_submissions")
            .select("assignments(course_id)")
            .eq("file_url", path)
            .maybeSingle(),
        ]);

        const actCourse = Array.isArray(actSub?.activities)
          ? actSub.activities[0]?.course_id
          : (actSub?.activities as unknown as { course_id?: string } | null)
              ?.course_id;
        const asgCourse = Array.isArray(asgSub?.assignments)
          ? asgSub.assignments[0]?.course_id
          : (asgSub?.assignments as unknown as { course_id?: string } | null)
              ?.course_id;
        const targetCourseId = actCourse ?? asgCourse;

        if (!targetCourseId) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const { data: assigned } = await admin
          .from("trainer_courses")
          .select("course_id")
          .eq("trainer_id", ctx.userId)
          .eq("course_id", targetCourseId)
          .maybeSingle();

        if (!assigned) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
    }
  }

  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, 300); // 5 minutes

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: error?.message ?? "File not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ signedUrl: data.signedUrl });
}
