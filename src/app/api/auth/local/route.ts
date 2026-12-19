import { NextResponse, type NextRequest } from "next/server";
import { recordLoginActivity } from "@/lib/auth";
import {
  authenticateLocalUser,
  getLocalSessionUserId,
  isLocalDevSandboxEnabled,
  LOCAL_SESSION_COOKIE,
  registerLocalStudent,
  signToken,
  updateLocalPassword,
} from "@/lib/local-dev-db";

export async function POST(request: NextRequest) {
  if (!isLocalDevSandboxEnabled()) {
    return NextResponse.json(
      { error: "Local sandbox auth is disabled when Supabase is configured." },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    action?: "login" | "register" | "password";
    email?: string;
    password?: string;
    full_name?: string;
    phone?: string;
    admin_only?: boolean;
  };

  if (body.action === "password") {
    const uid = await getLocalSessionUserId();
    if (!uid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!body.password || body.password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }
    const res = updateLocalPassword(uid, body.password);
    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  const ua = request.headers.get("user-agent") ?? "Unknown";
  const ip =
    request.headers.get("x-forwarded-for") ??
    request.headers.get("x-real-ip") ??
    "127.0.0.1";

  if (body.action === "register") {
    const email = body.email ?? "";
    const password = body.password ?? "";
    const fullName = body.full_name ?? "";
    if (!email || password.length < 6 || fullName.trim().length < 2) {
      return NextResponse.json(
        { error: "Valid name, email, and 6+ character password are required." },
        { status: 400 }
      );
    }

    const reg = registerLocalStudent({
      email,
      password,
      fullName,
      phone: body.phone ?? "",
    });
    if ("error" in reg) {
      return NextResponse.json({ error: reg.error }, { status: 400 });
    }

    await recordLoginActivity(reg.id, ua, ip);

    const token = signToken({
      userId: reg.id,
      exp: Date.now() + 7 * 86400000,
    });
    const res = NextResponse.json({ ok: true, role: "student" });
    res.cookies.set(LOCAL_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 86400,
    });
    return res;
  }

  // Default: login
  const authRes = authenticateLocalUser(body.email ?? "", body.password ?? "");
  if ("error" in authRes) {
    return NextResponse.json({ error: authRes.error }, { status: 401 });
  }

  if (body.admin_only && authRes.profile.role !== "admin") {
    return NextResponse.json(
      { error: "This account is not an Administrator account." },
      { status: 403 }
    );
  }

  await recordLoginActivity(authRes.user.id, ua, ip);

  const token = signToken({
    userId: authRes.user.id,
    exp: Date.now() + 7 * 86400000,
  });

  const res = NextResponse.json({
    ok: true,
    role: authRes.profile.role,
  });
  res.cookies.set(LOCAL_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 86400,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(LOCAL_SESSION_COOKIE);
  return res;
}
