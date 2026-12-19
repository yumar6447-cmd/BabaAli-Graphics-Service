import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { recordLoginActivity } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/portal";

  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/portal";

  if (code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        const ua = request.headers.get("user-agent") ?? "Unknown";
        const ip =
          request.headers.get("x-forwarded-for") ??
          request.headers.get("x-real-ip") ??
          null;
        await recordLoginActivity(data.user.id, ua, ip);
        return NextResponse.redirect(`${origin}${safeNext}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
