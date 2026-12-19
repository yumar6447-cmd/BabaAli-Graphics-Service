import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import type { Profile, UserRole } from "@/lib/types";

export interface AuthContext {
  userId: string;
  email: string;
  profile: Profile;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_active) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    profile: profile as Profile,
  };
}

export async function requireAuth(nextPath = "/portal"): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return ctx;
}

export async function requireRole(
  allowedRoles: UserRole[],
  nextPath = "/portal"
): Promise<AuthContext> {
  const ctx = await requireAuth(nextPath);
  if (!allowedRoles.includes(ctx.profile.role)) {
    redirect("/portal?error=forbidden");
  }
  return ctx;
}

export function parseUserAgent(ua: string) {
  const lower = ua.toLowerCase();

  let os = "Unknown OS";
  if (lower.includes("android")) os = "Android";
  else if (lower.includes("iphone") || lower.includes("ipad")) os = "iOS";
  else if (lower.includes("windows")) os = "Windows";
  else if (lower.includes("mac os") || lower.includes("macintosh")) os = "macOS";
  else if (lower.includes("linux")) os = "Linux";

  let browser = "Unknown Browser";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("chrome/") && !lower.includes("edg/"))
    browser = "Chrome";
  else if (lower.includes("firefox/")) browser = "Firefox";
  else if (lower.includes("safari/") && !lower.includes("chrome/"))
    browser = "Safari";

  const isMobile = /mobile|android|iphone|ipad/i.test(ua);
  const deviceLabel = `${isMobile ? "Mobile" : "Desktop"} (${os} · ${browser})`;

  return { deviceLabel, browser, os };
}

export async function recordLoginActivity(
  userId: string,
  userAgent: string,
  ipHeader: string | null
) {
  const admin = await createPrivilegedSupabaseClient();
  if (!admin) return;

  const { deviceLabel, browser, os } = parseUserAgent(userAgent);
  const ipHint = ipHeader ? ipHeader.split(",")[0].trim().slice(0, 45) : "";

  await admin.from("login_activity").insert({
    user_id: userId,
    device_label: deviceLabel,
    browser,
    os,
    ip_hint: ipHint,
  });
}

export async function logAdminAction(params: {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
}) {
  const admin = await createPrivilegedSupabaseClient();
  if (!admin) return;

  await admin.from("admin_activity_log").insert({
    actor_id: params.actorId,
    action: params.action,
    target_type: params.targetType,
    target_id: params.targetId ?? null,
    details: params.details ?? {},
  });
}
