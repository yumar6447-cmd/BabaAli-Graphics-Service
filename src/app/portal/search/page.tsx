import { Suspense } from "react";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";

async function SearchContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ q?: string }>;
}) {
  const [ctx, settings, params, supabase] = await Promise.all([
    requireAuth("/portal/search"),
    getPublicSiteSettings(),
    searchParamsPromise,
    createServerSupabaseClient(),
  ]);

  const query = (params.q ?? "").trim();
  const qLower = query.toLowerCase();

  const results: {
    kind: string;
    title: string;
    subtitle: string;
    href: string;
  }[] = [];

  if (supabase && query.length > 0) {
    const [cRes, secRes, actRes, asmRes, asgRes, annRes] = await Promise.all([
      supabase.from("courses").select("title, slug, short_description").eq("is_published", true),
      supabase.from("sections").select("name, schedule_text").eq("is_published", true),
      supabase.from("activities").select("title, instructions").eq("is_published", true),
      supabase.from("assessments").select("title, instructions").eq("is_published", true),
      supabase.from("assignments").select("title, instructions").eq("is_published", true),
      supabase.from("announcements").select("title, body").eq("is_published", true),
    ]);

    for (const c of cRes.data ?? []) {
      if (
        c.title.toLowerCase().includes(qLower) ||
        c.short_description.toLowerCase().includes(qLower)
      ) {
        results.push({
          kind: "Course",
          title: c.title,
          subtitle: c.short_description,
          href: `/portal/courses/${c.slug}`,
        });
      }
    }
    for (const s of secRes.data ?? []) {
      if (
        s.name.toLowerCase().includes(qLower) ||
        s.schedule_text.toLowerCase().includes(qLower)
      ) {
        results.push({
          kind: "Section",
          title: s.name,
          subtitle: s.schedule_text,
          href: "/portal/sections",
        });
      }
    }
    for (const a of actRes.data ?? []) {
      if (
        a.title.toLowerCase().includes(qLower) ||
        a.instructions.toLowerCase().includes(qLower)
      ) {
        results.push({
          kind: "Class Activity",
          title: a.title,
          subtitle: a.instructions,
          href: "/portal/activities",
        });
      }
    }
    for (const a of asmRes.data ?? []) {
      if (
        a.title.toLowerCase().includes(qLower) ||
        a.instructions.toLowerCase().includes(qLower)
      ) {
        results.push({
          kind: "Class Assessment",
          title: a.title,
          subtitle: a.instructions,
          href: "/portal/assessments",
        });
      }
    }
    for (const a of asgRes.data ?? []) {
      if (
        a.title.toLowerCase().includes(qLower) ||
        a.instructions.toLowerCase().includes(qLower)
      ) {
        results.push({
          kind: "Assignment",
          title: a.title,
          subtitle: a.instructions,
          href: "/portal/assignments",
        });
      }
    }
    for (const a of annRes.data ?? []) {
      if (
        a.title.toLowerCase().includes(qLower) ||
        a.body.toLowerCase().includes(qLower)
      ) {
        results.push({
          kind: "Announcement",
          title: a.title,
          subtitle: a.body,
          href: "/portal",
        });
      }
    }
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-6 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Portal Search
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Search Classes, Tasks &amp; Announcements
          </h1>
        </div>

        <form action="/portal/search" method="GET" className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search e.g. Paper Bags, Screen Printing, Batch..."
              className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] pl-11 pr-4 text-sm"
            />
          </div>
          <button
            type="submit"
            className="h-12 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C]"
          >
            Search
          </button>
        </form>

        {query && (
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase text-slate-500">
              {results.length} result{results.length === 1 ? "" : "s"} for &ldquo;
              {query}&rdquo;
            </p>
            {results.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-sm text-slate-500">
                No matching items found. Try another keyword.
              </div>
            ) : (
              results.map((r, i) => (
                <Link
                  key={i}
                  href={r.href}
                  className="block rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm hover:border-[#1D4ED8]"
                >
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1D4ED8]">
                    {r.kind}
                  </span>
                  <h2 className="mt-1 font-extrabold text-[#0F2D6B] dark:text-white">
                    {r.title}
                  </h2>
                  {r.subtitle && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {r.subtitle}
                    </p>
                  )}
                </Link>
              ))
            )}
          </div>
        )}
      </div>
    </PortalShell>
  );
}

export default function PortalSearchPage(props: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Searching portal...
        </div>
      }
    >
      <SearchContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
