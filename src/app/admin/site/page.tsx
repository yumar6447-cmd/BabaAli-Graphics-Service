import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { AdminSiteEditorClient } from "@/components/AdminSiteEditorClient";
import type { AdminActivityLogItem, CmsPageItem } from "@/lib/types";

async function AdminSiteContent() {
  const [ctx, settings] = await Promise.all([
    requireRole(["admin"], "/admin/site"),
    getPublicSiteSettings(),
  ]);

  const admin = await createPrivilegedSupabaseClient();
  let pages: CmsPageItem[] = [];
  let logs: AdminActivityLogItem[] = [];

  if (admin) {
    const [pRes, lRes] = await Promise.all([
      admin.from("cms_pages").select("*").order("sort_order", { ascending: true }),
      admin
        .from("admin_activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(25),
    ]);
    pages = (pRes.data ?? []) as CmsPageItem[];
    logs = (lRes.data ?? []) as AdminActivityLogItem[];
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Admin Studio
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Site, Colours, Pages &amp; Policy Editor
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Customize text, logo, colours, menus, contacts, FAQs, custom pages,
            and privacy text with live preview.
          </p>
        </div>

        <AdminSiteEditorClient
          initialSettings={settings}
          initialPages={pages}
          logs={logs}
        />
      </div>
    </PortalShell>
  );
}

export default function AdminSitePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading Site Editor...
        </div>
      }
    >
      <AdminSiteContent />
    </Suspense>
  );
}
