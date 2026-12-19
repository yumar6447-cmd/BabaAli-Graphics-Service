import Link from "next/link";
import {
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ClassIcon } from "@/components/ClassIcon";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getPublicSiteSettings, getPublishedCourses } from "@/lib/site-data";
import { formatPhoneToWhatsApp } from "@/lib/courses-catalog";

export default async function HomePage() {
  const [settings, courses] = await Promise.all([
    getPublicSiteSettings(),
    getPublishedCourses(),
  ]);

  const primaryPhone = settings.phones[0] ?? "09121638807";
  const secondaryPhone = settings.phones[1] ?? "09131905488";
  const whatsappUrl = `https://wa.me/${formatPhoneToWhatsApp(
    settings.whatsapp_number || primaryPhone
  )}`;

  const portalHighlights = [
    {
      icon: ClipboardCheck,
      title: "Practical Activities & Photo Uploads",
      desc: "Submit real workshop photos for Paper Bags, Screen Printing, Frames, and more right from your phone.",
    },
    {
      icon: Award,
      title: "QR-Verified Certificates",
      desc: "Download official PDF or image certificates with a unique verification code and scannable QR badge.",
    },
    {
      icon: CalendarDays,
      title: "Sections & Downloadable Timetables",
      desc: "Follow your batch schedule, attendance logs, deadlines, and live announcements in one place.",
    },
    {
      icon: ShieldCheck,
      title: "Private Student Records",
      desc: "Role-protected access ensures your grades, submissions, receipts, and login history stay private.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <SiteHeader
        portalName={settings.portal_name}
        primaryPhone={primaryPhone}
        logoUrl={settings.logo_url}
        navLinks={settings.nav_links}
      />

      <main className="flex-1">
        {/* Hero */}
        <section
          className="relative overflow-hidden border-b border-[var(--border)] text-white"
          style={{
            background: `linear-gradient(135deg, #0F2D6B 0%, ${settings.primary_blue} 60%, #1E3A8A 100%)`,
          }}
        >
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
            <div className="space-y-6 lg:col-span-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-100">
                <Sparkles className="h-3.5 w-3.5 text-[#FCA5A5]" />
                <span>Hands-On Vocational &amp; Print Training</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                {settings.hero_title || settings.portal_name}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-blue-100 sm:text-lg">
                {settings.hero_subtitle || settings.tagline} Enroll in
                structured batches, upload practical class work, track
                assessments, and earn verifiable certificates.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-6 text-sm font-bold text-white shadow-lg shadow-red-900/30 transition hover:bg-[#B91C1C]"
                >
                  <span>Create Student Account</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-white/40 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Student / Trainer Login
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-medium text-blue-100 sm:text-sm">
                <a
                  href={`tel:${primaryPhone}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20"
                >
                  <Phone className="h-4 w-4 text-red-300" />
                  <span>{primaryPhone}</span>
                </a>
                <a
                  href={`tel:${secondaryPhone}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20"
                >
                  <Phone className="h-4 w-4 text-red-300" />
                  <span>{secondaryPhone}</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-300" />
                  <span>WhatsApp Desk</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/20 bg-white p-6 text-slate-900 shadow-2xl dark:bg-[#162033] dark:text-white">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
                      Student Portal Overview
                    </p>
                    <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                      10 Practical Craft &amp; Design Classes
                    </h2>
                  </div>
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
                    Mobile-First
                  </span>
                </div>

                <ul className="mt-4 space-y-3 text-sm">
                  {[
                    "Step-by-step lessons, videos & downloadable guides",
                    "Class activities with camera photo uploads",
                    "Quizzes, assignments, marks & trainer feedback",
                    "Student ID card, attendance & downloadable reports",
                    "Paystack test-mode fee payments & PDF receipts",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                      <span className="text-slate-700 dark:text-slate-200">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex items-center justify-between rounded-xl bg-blue-50 p-3.5 text-xs dark:bg-blue-950/60">
                  <span className="font-semibold text-[#0F2D6B] dark:text-blue-200">
                    Need help choosing a class?
                  </span>
                  <Link
                    href="/contact"
                    className="font-bold text-[#DC2626] hover:underline"
                  >
                    Contact Training Desk →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10 Classes */}
        <section id="classes" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#DC2626] dark:bg-red-950/50 dark:text-red-300">
                Curriculum · Sample Course Preview
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#0F2D6B] sm:text-3xl dark:text-white">
                Explore Our 10 Training Classes
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600 dark:text-slate-300">
              Each class includes dedicated lessons, hands-on activities,
              assessments, section batches, and a verifiable completion
              certificate.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {courses.map((course) => (
              <article
                key={course.id}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#1D4ED8] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] ring-1 ring-blue-100 transition group-hover:bg-[#1D4ED8] group-hover:text-white dark:bg-blue-950/70 dark:text-blue-300 dark:ring-blue-900">
                      <ClassIcon iconKey={course.icon_key} className="h-6 w-6" />
                    </div>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Class {course.sort_order}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-extrabold text-[#0F2D6B] dark:text-white">
                    {course.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {course.short_description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    [SAMPLE] ₦{course.sample_fee_ngn.toLocaleString("en-NG")}
                  </span>
                  <Link
                    href="/register"
                    className="font-bold text-[#DC2626] hover:underline"
                  >
                    Enroll →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Portal Features */}
        <section className="border-y border-[var(--border)] bg-[var(--surface)] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-extrabold text-[#0F2D6B] sm:text-3xl dark:text-white">
                Built for Fast, Practical Learning
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                Designed to load quickly on slow mobile networks with large tap
                targets, readable contrast, and strict privacy controls.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {portalHighlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] dark:bg-red-950/50 dark:text-red-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#0F2D6B] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Contact CTA */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#0F2D6B] p-8 text-white shadow-lg sm:flex-row sm:items-center sm:p-10">
            <div className="space-y-2">
              <span className="inline-block rounded-full bg-[#DC2626] px-3 py-1 text-xs font-bold uppercase tracking-wider">
                Training Support
              </span>
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                Questions about class schedules or registration?
              </h2>
              <p className="text-sm text-blue-100">
                Call {primaryPhone} / {secondaryPhone} or email{" "}
                {settings.email}.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/contact"
                className="inline-flex h-12 items-center justify-center rounded-xl bg-white px-5 text-sm font-bold text-[#0F2D6B] transition hover:bg-blue-50"
              >
                Open Contact Page
              </Link>
              <Link
                href="/faq"
                className="inline-flex h-12 items-center justify-center rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
              >
                Read FAQ
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
