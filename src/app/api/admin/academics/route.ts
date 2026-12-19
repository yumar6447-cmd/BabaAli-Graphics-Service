import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext, logAdminAction } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";

async function canStaffManageCourse(
  admin: NonNullable<Awaited<ReturnType<typeof createPrivilegedSupabaseClient>>>,
  userId: string,
  role: string,
  courseId: string | null
) {
  if (role === "admin") return true;
  if (role !== "trainer" || !courseId) return false;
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
  const entity = String(body.entity ?? "");

  // Courses & Enrollments are Admin-only
  if (entity === "course") {
    if (ctx.profile.role !== "admin") {
      return NextResponse.json({ error: "Admin only" }, { status: 403 });
    }
    const title = String(body.title ?? "").trim();
    const slug = String(body.slug ?? title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-");
    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    const { data, error } = await admin
      .from("courses")
      .insert({
        title,
        slug,
        icon_key: String(body.icon_key ?? "graphics-design"),
        short_description: String(body.short_description ?? ""),
        description: String(body.short_description ?? ""),
        sample_fee_ngn: Math.max(0, Number(body.sample_fee_ngn ?? 0)),
        fee_ngn: Math.max(0, Number(body.sample_fee_ngn ?? 0)),
        sort_order: Number(body.sort_order ?? 11),
        is_published: body.is_published !== false,
        active: body.is_published !== false,
      })
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAction({
      actorId: ctx.userId,
      action: "create_course",
      targetType: "course",
      targetId: data.id,
      details: { title },
    });
    return NextResponse.json({ item: data });
  }

  if (entity === "enrollment") {
    if (ctx.profile.role !== "admin") {
      return NextResponse.json({ error: "Admin only" }, { status: 403 });
    }
    const { error } = await admin.from("enrollments").upsert(
      {
        student_id: String(body.student_id),
        course_id: String(body.course_id),
        section_id: body.section_id ? String(body.section_id) : null,
        status: "active",
      },
      { onConflict: "student_id,course_id" }
    );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAction({
      actorId: ctx.userId,
      action: "enroll_student",
      targetType: "enrollment",
      details: { student_id: body.student_id, course_id: body.course_id },
    });
    return NextResponse.json({ ok: true });
  }

  const courseId = body.course_id ? String(body.course_id) : null;
  const allowed = await canStaffManageCourse(
    admin,
    ctx.userId,
    ctx.profile.role,
    courseId
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Not authorized for this course." },
      { status: 403 }
    );
  }

  if (entity === "section") {
    const { data, error } = await admin
      .from("sections")
      .insert({
        course_id: courseId,
        name: String(body.name ?? "").trim(),
        schedule_text: String(body.schedule_text ?? "").trim(),
        room_or_mode: String(body.room_or_mode ?? "Studio Workshop [SAMPLE]"),
        trainer_id: body.trainer_id ? String(body.trainer_id) : null,
        start_date: body.start_date ? String(body.start_date) : null,
        end_date: body.end_date ? String(body.end_date) : null,
        capacity: Number(body.capacity ?? 25),
        is_published: body.is_published !== false,
      })
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAction({
      actorId: ctx.userId,
      action: "create_section",
      targetType: "section",
      targetId: data.id,
      details: { name: data.name, course_id: courseId },
    });
    return NextResponse.json({ item: data });
  }

  if (entity === "lesson") {
    const { data, error } = await admin
      .from("lessons")
      .insert({
        course_id: courseId,
        sort_order: Number(body.sort_order ?? 1),
        title: String(body.title ?? "").trim(),
        content_markdown: String(body.content_markdown ?? ""),
        video_url: body.video_url ? String(body.video_url) : null,
        image_url: body.image_url ? String(body.image_url) : null,
        attachment_url: body.attachment_url ? String(body.attachment_url) : null,
        attachment_name: body.attachment_name
          ? String(body.attachment_name)
          : null,
        is_published: body.is_published !== false,
        created_by: ctx.userId,
      })
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ item: data });
  }

  if (entity === "announcement") {
    const { data, error } = await admin
      .from("announcements")
      .insert({
        course_id: courseId,
        title: String(body.title ?? "").trim(),
        body: String(body.body ?? "").trim(),
        is_pinned: Boolean(body.is_pinned),
        is_published: body.is_published !== false,
        created_by: ctx.userId,
      })
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ item: data });
  }

  if (entity === "event") {
    const { data, error } = await admin
      .from("events")
      .insert({
        course_id: courseId,
        section_id: body.section_id ? String(body.section_id) : null,
        title: String(body.title ?? "").trim(),
        description: String(body.description ?? ""),
        event_type: String(body.event_type ?? "class"),
        starts_at: String(body.starts_at),
        ends_at: body.ends_at ? String(body.ends_at) : null,
        location: String(body.location ?? "BabaAli Studio [SAMPLE]"),
        is_published: body.is_published !== false,
        created_by: ctx.userId,
      })
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ item: data });
  }

  if (entity === "attendance") {
    const { error } = await admin.from("attendance_records").upsert(
      {
        course_id: courseId,
        section_id: body.section_id ? String(body.section_id) : null,
        student_id: String(body.student_id),
        session_date: String(body.session_date),
        status: String(body.status ?? "present"),
        notes: String(body.notes ?? ""),
        marked_by: ctx.userId,
      },
      { onConflict: "course_id,student_id,session_date" }
    );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown entity." }, { status: 400 });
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
  const entity = String(body.entity ?? "");
  const id = String(body.id ?? "");
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  if (entity === "course") {
    if (ctx.profile.role !== "admin") {
      return NextResponse.json({ error: "Admin only" }, { status: 403 });
    }
    const updates: Record<string, unknown> = {};
    if (typeof body.title === "string") updates.title = body.title.trim();
    if (typeof body.short_description === "string") {
      updates.short_description = body.short_description;
      updates.description = body.short_description;
    }
    if (typeof body.icon_key === "string") updates.icon_key = body.icon_key;
    if (body.sample_fee_ngn !== undefined) {
      const fee = Math.max(0, Number(body.sample_fee_ngn));
      updates.sample_fee_ngn = fee;
      updates.fee_ngn = fee;
    }
    if (typeof body.is_published === "boolean") {
      updates.is_published = body.is_published;
      updates.active = body.is_published;
    }

    const { error } = await admin.from("courses").update(updates).eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAction({
      actorId: ctx.userId,
      action: "update_course",
      targetType: "course",
      targetId: id,
      details: updates,
    });
    return NextResponse.json({ ok: true });
  }

  const tableMap: Record<string, string> = {
    section: "sections",
    lesson: "lessons",
    announcement: "announcements",
    event: "events",
  };
  const table = tableMap[entity];
  if (!table) {
    return NextResponse.json({ error: "Unknown entity." }, { status: 400 });
  }

  const { data: existing } = await admin
    .from(table)
    .select("course_id")
    .eq("id", id)
    .single();

  const allowed = await canStaffManageCourse(
    admin,
    ctx.userId,
    ctx.profile.role,
    existing?.course_id ?? null
  );
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const allowedUpdates: Record<string, unknown> = {};
  for (const key of [
    "title",
    "name",
    "schedule_text",
    "room_or_mode",
    "content_markdown",
    "video_url",
    "image_url",
    "attachment_url",
    "attachment_name",
    "body",
    "description",
    "event_type",
    "starts_at",
    "ends_at",
    "location",
    "is_published",
    "is_pinned",
    "sort_order",
    "capacity",
  ]) {
    if (key in body) allowedUpdates[key] = body[key];
  }

  const { error } = await admin.from(table).update(allowedUpdates).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: `update_${entity}`,
    targetType: entity,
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
  const entity = searchParams.get("entity") ?? "";
  const id = searchParams.get("id") ?? "";
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  if (entity === "course") {
    if (ctx.profile.role !== "admin") {
      return NextResponse.json({ error: "Admin only" }, { status: 403 });
    }
    const { error } = await admin.from("courses").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAction({
      actorId: ctx.userId,
      action: "delete_course",
      targetType: "course",
      targetId: id,
    });
    return NextResponse.json({ ok: true });
  }

  const tableMap: Record<string, string> = {
    section: "sections",
    lesson: "lessons",
    announcement: "announcements",
    event: "events",
  };
  const table = tableMap[entity];
  if (!table) {
    return NextResponse.json({ error: "Unknown entity." }, { status: 400 });
  }

  const { data: existing } = await admin
    .from(table)
    .select("course_id")
    .eq("id", id)
    .single();
  const allowed = await canStaffManageCourse(
    admin,
    ctx.userId,
    ctx.profile.role,
    existing?.course_id ?? null
  );
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { error } = await admin.from(table).delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: `delete_${entity}`,
    targetType: entity,
    targetId: id,
  });

  return NextResponse.json({ ok: true });
}
