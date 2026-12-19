/**
 * Stages 1-6 Multi-Role, RLS Isolation & Security Verification Script
 * Usage: node scripts/verify-all-stages.mjs
 * Requires .env.local + migrations 001_stage1_auth_roles.sql and 002_stages2_to_6_full_portal.sql
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error("Missing .env.local in project root.");
  }
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function ensureUser(admin, email, password, fullName, role) {
  const { data: list } = await admin.auth.admin.listUsers();
  let user = list?.users?.find((u) => u.email === email);
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error || !data.user) throw new Error(error?.message);
    user = data.user;
  } else {
    await admin.auth.admin.updateUserById(user.id, { password });
  }
  await admin
    .from("profiles")
    .update({ full_name: fullName, role, is_active: true })
    .eq("id", user.id);
  return user;
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  assert(url && anonKey && serviceKey, "Supabase env vars missing.");

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const pw = "BgscTest!2026";
  const adminUser = await ensureUser(admin, "sample.admin@bgsc.test", pw, "Sample Admin", "admin");
  const trainerUser = await ensureUser(admin, "sample.trainer@bgsc.test", pw, "Sample Trainer", "trainer");
  const s1 = await ensureUser(admin, "sample.student1@bgsc.test", pw, "Sample Student 1", "student");
  const s2 = await ensureUser(admin, "sample.student2@bgsc.test", pw, "Sample Student 2", "student");

  const { data: courses } = await admin
    .from("courses")
    .select("id, title")
    .order("sort_order", { ascending: true });
  assert(courses && courses.length >= 10, "All 10 classes must exist.");

  const assignedCourse = courses[0];
  const unassignedCourse = courses[2];

  // Assign course[0] only to Sample Trainer
  await admin.from("trainer_courses").delete().eq("trainer_id", trainerUser.id);
  await admin.from("trainer_courses").insert({
    trainer_id: trainerUser.id,
    course_id: assignedCourse.id,
    assigned_by: adminUser.id,
  });

  // Enroll both students in course[0]
  await admin.from("enrollments").upsert([
    { student_id: s1.id, course_id: assignedCourse.id, status: "active" },
    { student_id: s2.id, course_id: assignedCourse.id, status: "active" },
  ], { onConflict: "student_id,course_id" });

  // Seed Student 2 private activity submission, certificate & payment
  const { data: sampleAct } = await admin
    .from("activities")
    .insert({
      course_id: assignedCourse.id,
      title: "[SAMPLE] Verification Activity",
      instructions: "Upload photo",
      is_published: true,
      created_by: adminUser.id,
    })
    .select("id")
    .single();

  await admin.from("activity_submissions").upsert({
    activity_id: sampleAct.id,
    student_id: s2.id,
    photo_url: `${s2.id}/sample.jpg`,
    notes: "Student 2 private work",
  }, { onConflict: "activity_id,student_id" });

  await admin.from("certificates").upsert({
    certificate_number: "BGSC-CERT-TEST-S2",
    student_id: s2.id,
    course_id: assignedCourse.id,
    file_url: `${s2.id}/sample-cert.pdf`,
    file_type: "pdf",
    file_name: "sample-cert.pdf",
    issued_by: adminUser.id,
  }, { onConflict: "certificate_number" });

  await admin.from("payments").upsert({
    student_id: s2.id,
    course_id: assignedCourse.id,
    reference: "BGSC-TEST-PAY-S2",
    amount_ngn: 25000,
    status: "success",
    receipt_number: "BGSC-RCPT-TEST-S2",
  }, { onConflict: "reference" });

  // Authenticate as Student 1
  const s1Client = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
  await s1Client.auth.signInWithPassword({ email: "sample.student1@bgsc.test", password: pw });

  const { data: s1SeesS2Sub } = await s1Client.from("activity_submissions").select("*").eq("student_id", s2.id);
  assert(!s1SeesS2Sub || s1SeesS2Sub.length === 0, "Student 1 must NOT see Student 2 submissions.");

  const { data: s1SeesS2Cert } = await s1Client.from("certificates").select("*").eq("student_id", s2.id);
  assert(!s1SeesS2Cert || s1SeesS2Cert.length === 0, "Student 1 must NOT see Student 2 certificates.");

  const { data: s1SeesS2Pay } = await s1Client.from("payments").select("*").eq("student_id", s2.id);
  assert(!s1SeesS2Pay || s1SeesS2Pay.length === 0, "Student 1 must NOT see Student 2 payments.");

  const { error: roleEsc } = await s1Client.from("profiles").update({ role: "admin" }).eq("id", s1.id);
  assert(Boolean(roleEsc), "Student 1 must NOT escalate role.");

  // Authenticate as Trainer and verify course scoping
  const tClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
  await tClient.auth.signInWithPassword({ email: "sample.trainer@bgsc.test", password: pw });

  const { error: trainerUnassignedErr } = await tClient.from("activities").insert({
    course_id: unassignedCourse.id,
    title: "Unauthorized Trainer Activity",
    is_published: true,
  });
  assert(Boolean(trainerUnassignedErr), "Trainer must NOT insert activities into unassigned courses.");

  const { data: trainerAssignedAct, error: trainerAssignedErr } = await tClient
    .from("activities")
    .insert({
      course_id: assignedCourse.id,
      title: "[SAMPLE] Trainer Assigned Activity",
      is_published: true,
      created_by: trainerUser.id,
    })
    .select("id")
    .single();
  assert(!trainerAssignedErr && trainerAssignedAct, "Trainer CAN insert activity into assigned course.");

  // Cleanup test rows created by verification
  await admin.from("activities").delete().in("id", [sampleAct.id, trainerAssignedAct.id]);
  await admin.from("certificates").delete().eq("certificate_number", "BGSC-CERT-TEST-S2");
  await admin.from("payments").delete().eq("reference", "BGSC-TEST-PAY-S2");

  console.log("ALL STAGES 1-6 MULTI-ROLE & RLS ISOLATION TESTS PASSED.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
