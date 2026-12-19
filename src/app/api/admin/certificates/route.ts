import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext, logAdminAction } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";

function generateCertificateNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `BGSC-CERT-${year}-${rand}`;
}

export async function POST(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Service role key is not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    student_id?: string;
    course_id?: string;
    file_url?: string;
    file_type?: "pdf" | "image";
    file_name?: string;
    notes?: string;
  };

  if (
    !body.student_id ||
    !body.course_id ||
    !body.file_url ||
    !body.file_type ||
    !body.file_name
  ) {
    return NextResponse.json(
      { error: "Student, course, and uploaded certificate file are required." },
      { status: 400 }
    );
  }

  const certificateNumber = generateCertificateNumber();

  const { data, error } = await admin
    .from("certificates")
    .insert({
      certificate_number: certificateNumber,
      student_id: body.student_id,
      course_id: body.course_id,
      file_url: body.file_url,
      file_type: body.file_type,
      file_name: body.file_name,
      notes: body.notes ?? "",
      issued_by: ctx.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await admin.from("notifications").insert({
    user_id: body.student_id,
    title: "New Certificate Issued!",
    body: `Certificate ${certificateNumber} is ready to view and download.`,
    link: "/portal/certificates",
  });

  await logAdminAction({
    actorId: ctx.userId,
    action: "issue_certificate",
    targetType: "certificate",
    targetId: data.id,
    details: {
      certificate_number: certificateNumber,
      student_id: body.student_id,
      course_id: body.course_id,
    },
  });

  return NextResponse.json({ certificate: data });
}

export async function PATCH(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Service role key is not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    file_url?: string;
    file_type?: "pdf" | "image";
    file_name?: string;
    notes?: string;
    is_revoked?: boolean;
  };

  if (!body.id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (body.file_url) updates.file_url = body.file_url;
  if (body.file_type) updates.file_type = body.file_type;
  if (body.file_name) updates.file_name = body.file_name;
  if (body.notes !== undefined) updates.notes = body.notes;
  if (typeof body.is_revoked === "boolean")
    updates.is_revoked = body.is_revoked;

  const { error } = await admin
    .from("certificates")
    .update(updates)
    .eq("id", body.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: "update_certificate",
    targetType: "certificate",
    targetId: body.id,
    details: { replaced_file: Boolean(body.file_url), is_revoked: body.is_revoked },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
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
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  const { data: existing } = await admin
    .from("certificates")
    .select("certificate_number, file_url")
    .eq("id", id)
    .single();

  if (existing?.file_url) {
    await admin.storage.from("certificates").remove([existing.file_url]);
  }

  const { error } = await admin.from("certificates").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: "delete_certificate",
    targetType: "certificate",
    targetId: id,
    details: { certificate_number: existing?.certificate_number },
  });

  return NextResponse.json({ ok: true });
}
