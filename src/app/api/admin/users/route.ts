import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext, logAdminAction } from "@/lib/auth";
import {
  createAdminSupabaseClient,
  createPrivilegedSupabaseClient,
} from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/types";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const [{ data: users }, { data: assignments }, { data: courses }, { data: logs }] =
    await Promise.all([
      admin
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      admin.from("trainer_courses").select("trainer_id, course_id"),
      admin.from("courses").select("*").order("sort_order", { ascending: true }),
      admin
        .from("admin_activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  return NextResponse.json({
    users: users ?? [],
    assignments: assignments ?? [],
    courses: courses ?? [],
    logs: logs ?? [],
  });
}

export async function POST(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "Creating new user accounts directly requires SUPABASE_SERVICE_ROLE_KEY in environment variables. Alternatively, have the user sign up at /register and promote their role below.",
      },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
    full_name?: string;
    phone?: string;
    role?: UserRole;
    course_ids?: string[];
  };

  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  const fullName = body.full_name?.trim() ?? "";
  const phone = body.phone?.trim() ?? "";
  const role: UserRole =
    body.role === "admin" || body.role === "trainer" ? body.role : "student";
  const courseIds = Array.isArray(body.course_ids) ? body.course_ids : [];

  if (!email || !password || password.length < 6 || fullName.length < 2) {
    return NextResponse.json(
      { error: "Valid email, full name, and password (6+ chars) required." },
      { status: 400 }
    );
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser(
    {
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    }
  );

  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message ?? "Failed to create user." },
      { status: 400 }
    );
  }

  const newUserId = created.user.id;

  await admin
    .from("profiles")
    .update({
      full_name: fullName,
      phone,
      role,
    })
    .eq("id", newUserId);

  if (role === "trainer" && courseIds.length > 0) {
    await admin.from("trainer_courses").insert(
      courseIds.map((courseId) => ({
        trainer_id: newUserId,
        course_id: courseId,
        assigned_by: ctx.userId,
      }))
    );
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: "create_user",
    targetType: "profile",
    targetId: newUserId,
    details: { email, role, course_count: courseIds.length },
  });

  return NextResponse.json({ ok: true, userId: newUserId });
}

export async function PATCH(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    user_id?: string;
    role?: UserRole;
    is_active?: boolean;
    course_ids?: string[];
  };

  if (!body.user_id) {
    return NextResponse.json({ error: "user_id is required." }, { status: 400 });
  }

  // Prevent admin from accidentally demoting or deactivating themselves
  if (
    body.user_id === ctx.userId &&
    ((body.role && body.role !== "admin") || body.is_active === false)
  ) {
    return NextResponse.json(
      { error: "You cannot demote or deactivate your own admin account." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (
    body.role === "admin" ||
    body.role === "trainer" ||
    body.role === "student"
  ) {
    updates.role = body.role;
  }
  if (typeof body.is_active === "boolean") {
    updates.is_active = body.is_active;
  }

  if (Object.keys(updates).length > 0) {
    const { error } = await admin
      .from("profiles")
      .update(updates)
      .eq("id", body.user_id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
  }

  if (Array.isArray(body.course_ids)) {
    await admin
      .from("trainer_courses")
      .delete()
      .eq("trainer_id", body.user_id);

    if (body.course_ids.length > 0) {
      await admin.from("trainer_courses").insert(
        body.course_ids.map((courseId) => ({
          trainer_id: body.user_id!,
          course_id: courseId,
          assigned_by: ctx.userId,
        }))
      );
    }
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: "update_user_role_or_courses",
    targetType: "profile",
    targetId: body.user_id,
    details: {
      role: body.role,
      is_active: body.is_active,
      course_ids: body.course_ids,
    },
  });

  return NextResponse.json({ ok: true });
}
