import Link from "next/link";
import { Mail, MessageCircle, Phone, Clock, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getPublicSiteSettings } from "@/lib/site-data";
import { formatPhoneToWhatsApp } from "@/lib/courses-catalog";

export default async function ContactPage() {
  const settings = await getPublicSiteSettings();
  const primaryPhone = settings.phones[0] ?? "09121638807";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <SiteHeader
        portalName={settings.portal_name}
        primaryPhone={primaryPhone}
        logoUrl={settings.logo_url}
        navLinks={settings.nav_links}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
        <div className="space-y-3">
          <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#DC2626] dark:bg-red-950/50 dark:text-red-300">
            Student Admissions &amp; Support
          </span>
          <h1 className="text-3xl font-extrabold text-[#0F2D6B] sm:text-4xl dark:text-white">
            Contact {settings.portal_name}
          </h1>
          <p className="max-w-2xl text-base text-slate-600 dark:text-slate-300">
            Reach our training desk directly for class enrollment help, section
            timetables, or certificate verification support.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {settings.phones.map((phone, idx) => {
            const waLink = `https://wa.me/${formatPhoneToWhatsApp(phone)}?text=${encodeURIComponent(
              "Hello BabaAli Graphics Service Classes, I have a question about student training."
            )}`;
            return (
              <div
                key={phone}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
                  Training Desk Line {idx + 1}
                </p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F2D6B] dark:text-white">
                  {phone}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={`tel:${phone}`}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-sm font-bold text-white transition hover:bg-[#1E40AF]"
                  >
                    <Phone className="h-4 w-4" />
                    <span>Click to Call</span>
                  </a>
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp Chat</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Official Email
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Send student support inquiries or documentation requests anytime.
            </p>
            <a
              href={`mailto:${settings.email}`}
              className="mt-4 inline-flex h-11 items-center rounded-xl border border-[#1D4ED8] px-4 text-sm font-bold text-[#1D4ED8] hover:bg-blue-50 dark:border-blue-400 dark:text-blue-300 dark:hover:bg-blue-950/60"
            >
              {settings.email}
            </a>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] dark:bg-red-950/50 dark:text-red-300">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              [SAMPLE] Training Support Hours
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Monday – Saturday: 9:00 AM – 5:00 PM (Sample schedule; confirm
              your section timetable inside the Student Portal).
            </p>
            <Link
              href="/faq"
              className="mt-4 inline-flex h-11 items-center gap-2 text-sm font-bold text-[#DC2626] hover:underline"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>View Frequently Asked Questions →</span>
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
