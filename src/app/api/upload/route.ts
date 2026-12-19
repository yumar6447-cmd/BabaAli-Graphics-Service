import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import {
  sanitizeFileName,
  UPLOAD_RULES,
  validateUploadFile,
  type UploadBucket,
} from "@/lib/uploads";

export async function POST(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Storage service role key is not configured." },
      { status: 503 }
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const bucket = formData.get("bucket") as UploadBucket | null;
  const file = formData.get("file");
  const photoOnly = formData.get("photoOnly") === "true";
  const folderHint = String(formData.get("folder") ?? "");

  if (!bucket || !(bucket in UPLOAD_RULES)) {
    return NextResponse.json({ error: "Invalid bucket." }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  // Enforce role permissions per bucket
  if (
    (bucket === "site-assets" || bucket === "certificates") &&
    ctx.profile.role !== "admin"
  ) {
    return NextResponse.json(
      { error: "Only administrators can upload to this bucket." },
      { status: 403 }
    );
  }

  if (
    bucket === "course-materials" &&
    ctx.profile.role !== "admin" &&
    ctx.profile.role !== "trainer"
  ) {
    return NextResponse.json(
      { error: "Only staff can upload course materials." },
      { status: 403 }
    );
  }

  const validationError = validateUploadFile(bucket, file, photoOnly);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const safeName = sanitizeFileName(file.name);
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // Always scope student uploads to their own userId folder
  let objectPath = `${ctx.userId}/${uniquePrefix}-${safeName}`;
  if (bucket === "site-assets") {
    objectPath = `brand/${uniquePrefix}-${safeName}`;
  } else if (bucket === "certificates") {
    const cleanTarget = folderHint.replace(/[^a-zA-Z0-9_-]/g, "") || "issued";
    objectPath = `${cleanTarget}/${uniquePrefix}-${safeName}`;
  } else if (bucket === "course-materials") {
    const cleanCourse = folderHint.replace(/[^a-zA-Z0-9_-]/g, "") || "general";
    objectPath = `${cleanCourse}/${uniquePrefix}-${safeName}`;
  }

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await admin.storage
    .from(bucket)
    .upload(objectPath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 400 });
  }

  const isPublic = UPLOAD_RULES[bucket].publicBucket;
  let url = objectPath;
  if (isPublic) {
    const { data } = admin.storage.from(bucket).getPublicUrl(objectPath);
    url = data.publicUrl;
  }

  return NextResponse.json({
    bucket,
    path: objectPath,
    url,
    fileName: file.name,
    mimeType: file.type,
  });
}
