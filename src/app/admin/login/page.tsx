import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AuthForm } from "@/components/AuthForm";
import { getPublicSiteSettings } from "@/lib/site-data";
import { getPublicEnv } from "@/lib/env";
import { isLocalDevSandboxEnabled } from "@/lib/local-dev-db";

export default async function AdminLoginPage() {
  const settings = await getPublicSiteSettings();
  const { isSupabaseConfigured } = getPublicEnv();
  const localDevMode = isLocalDevSandboxEnabled();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)]">
      <SiteHeader
        portalName={settings.portal_name}
        primaryPhone={settings.phones[0] ?? "09121638807"}
        logoUrl={settings.logo_url}
        navLinks={settings.nav_links}
      />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense
          fallback={
            <div className="h-96 w-full max-w-md animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
          }
        >
          <AuthForm
            mode="login"
            isConfigured={isSupabaseConfigured}
            localDevMode={localDevMode}
            adminOnly={true}
          />
        </Suspense>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
