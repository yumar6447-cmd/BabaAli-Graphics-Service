import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext, logAdminAction } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";

export async function GET() {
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

  const [{ data: settings }, { data: pages }, { data: logs }] =
    await Promise.all([
      admin.from("site_settings").select("*").eq("id", 1).single(),
      admin.from("cms_pages").select("*").order("sort_order", { ascending: true }),
      admin
        .from("admin_activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

  return NextResponse.json({
    settings,
    pages: pages ?? [],
    logs: logs ?? [],
  });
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

  const body = (await request.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  if (body.kind === "cms_page") {
    const page = body.page as Record<string, unknown> | undefined;
    if (!page || typeof page.title !== "string" || typeof page.slug !== "string") {
      return NextResponse.json(
        { error: "Page title and slug are required." },
        { status: 400 }
      );
    }

    const cleanSlug = page.slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "-");

    if (page.id) {
      const { error } = await admin
        .from("cms_pages")
        .update({
          slug: cleanSlug,
          title: page.title.trim(),
          summary: String(page.summary ?? ""),
          body: String(page.body ?? ""),
          hero_image_url:
            typeof page.hero_image_url === "string" ? page.hero_image_url : null,
          is_published: page.is_published !== false,
          sort_order: Number(page.sort_order ?? 1),
        })
        .eq("id", String(page.id));
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      await logAdminAction({
        actorId: ctx.userId,
        action: "update_cms_page",
        targetType: "cms_page",
        targetId: String(page.id),
        details: { slug: cleanSlug, title: page.title },
      });
    } else {
      const { data: inserted, error } = await admin
        .from("cms_pages")
        .insert({
          slug: cleanSlug,
          title: page.title.trim(),
          summary: String(page.summary ?? ""),
          body: String(page.body ?? ""),
          hero_image_url:
            typeof page.hero_image_url === "string" ? page.hero_image_url : null,
          is_published: page.is_published !== false,
          sort_order: Number(page.sort_order ?? 1),
        })
        .select("id")
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      await logAdminAction({
        actorId: ctx.userId,
        action: "create_cms_page",
        targetType: "cms_page",
        targetId: inserted?.id,
        details: { slug: cleanSlug, title: page.title },
      });
    }
    return NextResponse.json({ ok: true });
  }

  const updates: Record<string, unknown> = {};
  const textFields = [
    "portal_name",
    "tagline",
    "hero_title",
    "hero_subtitle",
    "contact_hours",
    "email",
    "whatsapp_number",
    "primary_blue",
    "primary_red",
    "logo_url",
    "privacy_version",
    "privacy_policy_text",
  ];
  for (const field of textFields) {
    if (field in body) {
      updates[field] = body[field];
    }
  }
  if (Array.isArray(body.phones)) updates.phones = body.phones;
  if (Array.isArray(body.faqs)) updates.faqs = body.faqs;
  if (Array.isArray(body.nav_links)) updates.nav_links = body.nav_links;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No site setting updates provided." },
      { status: 400 }
    );
  }

  const { error } = await admin
    .from("site_settings")
    .update(updates)
    .eq("id", 1);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: "update_site_settings",
    targetType: "site_settings",
    targetId: "1",
    details: { updated_fields: Object.keys(updates) },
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
  const pageId = searchParams.get("pageId");
  if (!pageId) {
    return NextResponse.json({ error: "pageId is required." }, { status: 400 });
  }

  const { error } = await admin.from("cms_pages").delete().eq("id", pageId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: ctx.userId,
    action: "delete_cms_page",
    targetType: "cms_page",
    targetId: pageId,
  });

  return NextResponse.json({ ok: true });
}
