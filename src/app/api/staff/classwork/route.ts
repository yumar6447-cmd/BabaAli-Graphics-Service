import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext, logAdminAction } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";

type ClassworkKind = "activity" | "assessment" | "assignment";

const TABLE_BY_KIND: Record<ClassworkKind, string> = {
  activity: "activities",
  assessment: "assessments",
  assignment: "assignments",
};

async function verifyCourseAccess(
  admin: NonNullable<Awaited<ReturnType<typeof createPrivilegedSupabaseClient>>>,
  userId: string,
  role: string,
  courseId: string
) {
  if (role === "admin") return true;
  if (role !== "trainer") return false;
  const { data } = await admin
    .from("trainer_courses")
    .select("course_id")
    .eq("trainer_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();
  return Boolean(data);
}

export async function POST(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx || (ctx.profile.role !== "admin" && ctx.profile.role !== "trainer")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Service role key is not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;
  const kind = body.kind as ClassworkKind;
  if (!kind || !(kind in TABLE_BY_KIND)) {
    return NextResponse.json({ error: "Invalid classwork kind." }, { status: 400 });
  }

  const courseId = String(body.course_id ?? "");
  const title = String(body.title ?? "").trim();
  if (!courseId || !title) {
    return NextResponse.json(
      { error: "Course and title are required." },
      { status: 400 }
    );
  }

  const allowed = await verifyCourseAccess(
    admin,
    ctx.userId,
    ctx.profile.role,
    courseId
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "You can only create classwork for your assigned courses." },
      { status: 403 }
    );
  }

  const payload: Record<string, unknown> = {
    course_id: courseId,
    section_id: body.section_id ? String(body.section_id) : null,
    title,
    instructions: String(body.instructions ?? ""),
    attachment_url: body.attachment_url ? String(body.attachment_url) : null,
    attachment_name: body.attachment_name ? String(body.attachment_name) : null,
    due_date: body.due_date ? String(body.due_date) : null,
    max_marks: Math.max(1, Number(body.max_marks ?? 100)),
    is_published: body.is_published !== false,
    created_by: ctx.userId,
  };

  if (kind === "assessment") {
    payload.time_limit_minutes = Math.max(
      5,
      Number(body.time_limit_minutes ?? 30)
    );
    payload.questions = Array.isArray(body.questions) ? body.questions : [];
  }

  const table = TABLE_BY_KIND[kind];
  const { data, error } = await admin
    .from(table)
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Notify enrolled students if published
  if (payload.is_published) {
    const { data: enrolled } = await admin
      .from("enrollments")
      .select("student_id")
      .eq("course_id", courseId)
      .eq("status", "active");

    if (enrolled && enrolled.length > 0) {
      const linkMap: Record<ClassworkKind, string> = {
        activity: "/portal/activities",
        assessment: "/portal/assessments",
        assignment: "/portal/assignments",
      };
      await admin.from("notifications").insert(
        enrolled.map((row) => ({
          user_id: row.student_id,
          title: `New ${kind}: ${title}`,
          body: "Check instructions and due date inside your student portal.",
          link: linkMap[kind],
        }))
      );
    }
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: `create_${kind}`,
    targetType: kind,
    targetId: data.id,
    details: { title, course_id: courseId },
  });

  return NextResponse.json({ item: data });
}

export async function PATCH(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx || (ctx.profile.role !== "admin" && ctx.profile.role !== "trainer")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Service role key is not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  // Grading a submission or assessment attempt
  if (body.action === "grade") {
    const targetKind = String(body.kind ?? "");
    const submissionId = String(body.submission_id ?? "");
    const marks = Number(body.marks ?? 0);
    const feedback = String(body.feedback ?? "");
    const status = String(body.status ?? "graded");

    if (!submissionId) {
      return NextResponse.json(
        { error: "submission_id is required." },
        { status: 400 }
      );
    }

    if (targetKind === "activity_submission") {
      const { data: sub } = await admin
        .from("activity_submissions")
        .select("student_id, activities(course_id, title)")
        .eq("id", submissionId)
        .single();
      const act = Array.isArray(sub?.activities)
        ? sub.activities[0]
        : (sub?.activities as unknown as { course_id?: string; title?: string } | null);
      if (
        !act?.course_id ||
        !(await verifyCourseAccess(
          admin,
          ctx.userId,
          ctx.profile.role,
          act.course_id
        ))
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const { error } = await admin
        .from("activity_submissions")
        .update({
          marks,
          feedback,
          status: status === "resubmit" ? "resubmit" : "graded",
          graded_by: ctx.userId,
          graded_at: new Date().toISOString(),
        })
        .eq("id", submissionId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      if (sub?.student_id) {
        await admin.from("notifications").insert({
          user_id: sub.student_id,
          title: `Activity graded: ${act.title ?? "Class Activity"}`,
          body: `Score: ${marks}. ${feedback}`.trim(),
          link: "/portal/activities",
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (targetKind === "assignment_submission") {
      const { data: sub } = await admin
        .from("assignment_submissions")
        .select("student_id, assignments(course_id, title)")
        .eq("id", submissionId)
        .single();
      const asg = Array.isArray(sub?.assignments)
        ? sub.assignments[0]
        : (sub?.assignments as unknown as { course_id?: string; title?: string } | null);
      if (
        !asg?.course_id ||
        !(await verifyCourseAccess(
          admin,
          ctx.userId,
          ctx.profile.role,
          asg.course_id
        ))
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const { error } = await admin
        .from("assignment_submissions")
        .update({
          marks,
          feedback,
          status: status === "resubmit" ? "resubmit" : "graded",
          graded_by: ctx.userId,
          graded_at: new Date().toISOString(),
        })
        .eq("id", submissionId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      if (sub?.student_id) {
        await admin.from("notifications").insert({
          user_id: sub.student_id,
          title: `Assignment graded: ${asg.title ?? "Assignment"}`,
          body: `Score: ${marks}. ${feedback}`.trim(),
          link: "/portal/assignments",
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (targetKind === "assessment_attempt") {
      const { data: att } = await admin
        .from("assessment_attempts")
        .select("student_id, assessments(course_id, title)")
        .eq("id", submissionId)
        .single();
      const asm = Array.isArray(att?.assessments)
        ? att.assessments[0]
        : (att?.assessments as unknown as { course_id?: string; title?: string } | null);
      if (
        !asm?.course_id ||
        !(await verifyCourseAccess(
          admin,
          ctx.userId,
          ctx.profile.role,
          asm.course_id
        ))
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const { error } = await admin
        .from("assessment_attempts")
        .update({
          score: marks,
          feedback,
          status: "graded",
        })
        .eq("id", submissionId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { error: "Unknown submission type." },
      { status: 400 }
    );
  }

  // Edit / publish / hide a classwork item
  const kind = body.kind as ClassworkKind;
  const id = String(body.id ?? "");
  if (!kind || !(kind in TABLE_BY_KIND) || !id) {
    return NextResponse.json(
      { error: "kind and id are required." },
      { status: 400 }
    );
  }

  const table = TABLE_BY_KIND[kind];
  const { data: existing } = await admin
    .from(table)
    .select("course_id")
    .eq("id", id)
    .single();
  if (
    !existing ||
    !(await verifyCourseAccess(
      admin,
      ctx.userId,
      ctx.profile.role,
      existing.course_id
    ))
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updates: Record<string, unknown> = {};
  for (const field of [
    "title",
    "instructions",
    "due_date",
    "max_marks",
    "is_published",
    "section_id",
    "attachment_url",
    "attachment_name",
    "time_limit_minutes",
    "questions",
  ]) {
    if (field in body) updates[field] = body[field];
  }

  const { error } = await admin.from(table).update(updates).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: `update_${kind}`,
    targetType: kind,
    targetId: id,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx || (ctx.profile.role !== "admin" && ctx.profile.role !== "trainer")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Service role key is not configured." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") as ClassworkKind | null;
  const id = searchParams.get("id") ?? "";
  if (!kind || !(kind in TABLE_BY_KIND) || !id) {
    return NextResponse.json(
      { error: "kind and id are required." },
      { status: 400 }
    );
  }

  const table = TABLE_BY_KIND[kind];
  const { data: existing } = await admin
    .from(table)
    .select("course_id, title")
    .eq("id", id)
    .single();
  if (
    !existing ||
    !(await verifyCourseAccess(
      admin,
      ctx.userId,
      ctx.profile.role,
      existing.course_id
    ))
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { error } = await admin.from(table).delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: `delete_${kind}`,
    targetType: kind,
    targetId: id,
    details: { title: existing.title },
  });

  return NextResponse.json({ ok: true });
}
