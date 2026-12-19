import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  return NextResponse.json({ profile });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  // Strictly allow only safe self-editable student profile fields.
  // Role, student_code, grades, payments, certificates, and login_activity are never editable here.
  const updates: Record<string, unknown> = {};

  if (typeof body.full_name === "string") {
    const trimmed = body.full_name.trim();
    if (trimmed.length < 2 || trimmed.length > 100) {
      return NextResponse.json(
        { error: "Full name must be between 2 and 100 characters." },
        { status: 400 }
      );
    }
    updates.full_name = trimmed;
  }

  if (typeof body.phone === "string") {
    updates.phone = body.phone.trim().slice(0, 30);
  }

  if (typeof body.address === "string") {
    updates.address = body.address.trim().slice(0, 250);
  }

  if (
    typeof body.avatar_url === "string" &&
    (body.avatar_url.startsWith("http") ||
      body.avatar_url.startsWith("/api/files/local?"))
  ) {
    updates.avatar_url = body.avatar_url.slice(0, 500);
  }

  if (
    body.theme === "light" ||
    body.theme === "dark" ||
    body.theme === "system"
  ) {
    updates.theme = body.theme;
  }

  if (
    body.notification_prefs &&
    typeof body.notification_prefs === "object" &&
    !Array.isArray(body.notification_prefs)
  ) {
    const prefs = body.notification_prefs as Record<string, unknown>;
    updates.notification_prefs = {
      email: Boolean(prefs.email),
      announcements: Boolean(prefs.announcements),
      deadlines: Boolean(prefs.deadlines),
    };
  }

  if (body.accept_privacy === true) {
    const settings = await getPublicSiteSettings();
    updates.privacy_accepted_at = new Date().toISOString();
    updates.privacy_version = settings.privacy_version;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid editable profile fields provided." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ profile: data });
}
