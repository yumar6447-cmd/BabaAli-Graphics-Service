/**
 * Stage 1 Multi-Role & RLS Isolation Verification Script
 * Usage: node scripts/verify-stage1.mjs
 * Requires .env.local with NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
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
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function ensureTestUser(admin, email, password, fullName, role) {
  const { data: list } = await admin.auth.admin.listUsers();
  let user = list?.users?.find((u) => u.email === email);

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error || !data.user) {
      throw new Error(`Failed creating ${email}: ${error?.message}`);
    }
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

  if (!url || !anonKey || !serviceKey) {
    throw new Error("Supabase env vars missing in .env.local");
  }

  const adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const testPw = "BgscTest!2026";
  const adminUser = await ensureTestUser(
    adminClient,
    "sample.admin@bgsc.test",
    testPw,
    "Sample Admin",
    "admin"
  );
  const trainerUser = await ensureTestUser(
    adminClient,
    "sample.trainer@bgsc.test",
    testPw,
    "Sample Trainer",
    "trainer"
  );
  const student1 = await ensureTestUser(
    adminClient,
    "sample.student1@bgsc.test",
    testPw,
    "Sample Student 1",
    "student"
  );
  const student2 = await ensureTestUser(
    adminClient,
    "sample.student2@bgsc.test",
    testPw,
    "Sample Student 2",
    "student"
  );

  // Assign first 2 courses to Sample Trainer
  const { data: courses } = await adminClient
    .from("courses")
    .select("id, title")
    .order("sort_order", { ascending: true })
    .limit(2);
  assert(courses && courses.length === 2, "Seeded courses must exist");

  await adminClient
    .from("trainer_courses")
    .delete()
    .eq("trainer_id", trainerUser.id);
  await adminClient.from("trainer_courses").insert(
    courses.map((c) => ({
      trainer_id: trainerUser.id,
      course_id: c.id,
      assigned_by: adminUser.id,
    }))
  );

  // Insert sample login activity for Student 2
  await adminClient.from("login_activity").insert({
    user_id: student2.id,
    device_label: "Mobile (Android · Chrome)",
    browser: "Chrome",
    os: "Android",
  });

  // Sign in as Student 1 using anon key
  const s1Client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: s1Err } = await s1Client.auth.signInWithPassword({
    email: "sample.student1@bgsc.test",
    password: testPw,
  });
  assert(!s1Err, `Student 1 login failed: ${s1Err?.message}`);

  // 1. Student 1 MUST NOT see Student 2's profile
  const { data: s1SeesS2 } = await s1Client
    .from("profiles")
    .select("*")
    .eq("id", student2.id);
  assert(
    !s1SeesS2 || s1SeesS2.length === 0,
    "Student 1 must not see Student 2 profile"
  );

  // 2. Student 1 MUST NOT see Student 2's login activity
  const { data: s1SeesS2Logs } = await s1Client
    .from("login_activity")
    .select("*")
    .eq("user_id", student2.id);
  assert(
    !s1SeesS2Logs || s1SeesS2Logs.length === 0,
    "Student 1 must not see Student 2 login activity"
  );

  // 3. Student 1 MUST NOT escalate role to admin
  const { error: escErr } = await s1Client
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", student1.id);
  assert(Boolean(escErr), "Student 1 must be blocked from changing role");

  // Sign in as Trainer
  const tClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: tErr } = await tClient.auth.signInWithPassword({
    email: "sample.trainer@bgsc.test",
    password: testPw,
  });
  assert(!tErr, `Trainer login failed: ${tErr?.message}`);

  const { data: tCourses } = await tClient
    .from("trainer_courses")
    .select("course_id");
  assert(
    tCourses && tCourses.length === 2,
    "Trainer should see their 2 assigned courses"
  );

  // Sign in as Admin
  const aClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: aErr } = await aClient.auth.signInWithPassword({
    email: "sample.admin@bgsc.test",
    password: testPw,
  });
  assert(!aErr, `Admin login failed: ${aErr?.message}`);

  const { data: allProfiles } = await aClient.from("profiles").select("id");
  assert(
    allProfiles && allProfiles.length >= 4,
    "Admin should be able to view all profiles"
  );

  console.log("ALL STAGE 1 MULTI-ROLE & RLS CHECKS PASSED.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
