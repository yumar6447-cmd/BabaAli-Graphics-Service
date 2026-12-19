import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FaqAccordion } from "@/components/FaqAccordion";
import { getPublicSiteSettings } from "@/lib/site-data";

export default async function FaqPage() {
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
        <div className="mb-8 space-y-2">
          <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300">
            Student Help Center
          </span>
          <h1 className="text-3xl font-extrabold text-[#0F2D6B] sm:text-4xl dark:text-white">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Quick answers about enrollment, classes, certificates, and portal
            access.
          </p>
        </div>

        <FaqAccordion items={settings.faqs} />

        <div className="mt-10 rounded-2xl border border-blue-200 bg-blue-50 p-6 dark:border-blue-900 dark:bg-blue-950/40">
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Still have a question?
          </h2>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            Reach our support team via phone, WhatsApp, or email.
          </p>
          <Link
            href="/contact"
            className="mt-4 inline-flex h-11 items-center rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C]"
          >
            Go to Contact Page
          </Link>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
