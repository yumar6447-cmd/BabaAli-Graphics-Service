import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getPublicSiteSettings } from "@/lib/site-data";

export default async function PrivacyPage() {
  const settings = await getPublicSiteSettings();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <SiteHeader
        portalName={settings.portal_name}
        primaryPhone={settings.phones[0] ?? "09121638807"}
        logoUrl={settings.logo_url}
        navLinks={settings.nav_links}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
            <h1 className="text-2xl font-extrabold text-[#0F2D6B] sm:text-3xl dark:text-white">
              Privacy &amp; Training Policies
            </h1>
            <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
              Version {settings.privacy_version}
            </span>
          </div>
          <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {settings.privacy_policy_text}
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
