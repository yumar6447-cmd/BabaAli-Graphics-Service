/**
 * Create a live Supabase Administrator account using .env.local credentials.
 * Usage: node scripts/create-admin.mjs admin@example.com StrongPass123 "BabaAli Admin"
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

async function main() {
  const [email, password, fullName = "Portal Admin"] = process.argv.slice(2);
  if (!email || !password || password.length < 6) {
    console.error(
      'Usage: node scripts/create-admin.mjs <email> <password(6+ chars)> ["Full Name"]'
    );
    process.exit(1);
  }

  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: list } = await admin.auth.admin.listUsers();
  let user = list?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase());

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error || !data.user) throw new Error(error?.message ?? "Failed to create admin.");
    user = data.user;
  } else {
    await admin.auth.admin.updateUserById(user.id, { password });
  }

  const { error: profErr } = await admin
    .from("profiles")
    .update({ full_name: fullName, role: "admin", is_active: true })
    .eq("id", user.id);

  if (profErr) throw new Error(profErr.message);

  console.log(`Admin ready: ${email} (role = admin). Sign in at /admin/login`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
