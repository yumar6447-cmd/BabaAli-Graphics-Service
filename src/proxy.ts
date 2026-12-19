import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";

const PROTECTED_PREFIXES = ["/portal", "/admin", "/trainer"];
const AUTH_ROUTES = ["/login", "/register", "/admin/login"];
const LOCAL_SESSION_COOKIE = "bgsc_local_session";

export async function proxy(request: NextRequest) {
  const { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } = getPublicEnv();

  let response = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;
  const isAdminLogin = pathname === "/admin/login";
  const isProtected =
    !isAdminLogin &&
    PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isAuthPage = AUTH_ROUTES.some((route) => pathname === route);

  if (!isSupabaseConfigured) {
    if (process.env.NODE_ENV !== "production") {
      const hasLocalSession = Boolean(
        request.cookies.get(LOCAL_SESSION_COOKIE)?.value
      );
      if (isProtected && !hasLocalSession) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = pathname.startsWith("/admin")
          ? "/admin/login"
          : "/login";
        loginUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(loginUrl);
      }
      if (isAuthPage && hasLocalSession) {
        const portalUrl = request.nextUrl.clone();
        portalUrl.pathname = pathname === "/admin/login" ? "/admin" : "/portal";
        portalUrl.searchParams.delete("next");
        return NextResponse.redirect(portalUrl);
      }
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = pathname.startsWith("/admin")
      ? "/admin/login"
      : "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && user) {
    const portalUrl = request.nextUrl.clone();
    portalUrl.pathname = pathname === "/admin/login" ? "/admin" : "/portal";
    portalUrl.searchParams.delete("next");
    return NextResponse.redirect(portalUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
