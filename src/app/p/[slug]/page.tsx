import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { getPublicSiteSettings } from "@/lib/site-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

async function CustomCmsPageInner({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const [{ slug }, settings] = await Promise.all([
    paramsPromise,
    getPublicSiteSettings(),
  ]);

  const supabase = createPublicSupabaseClient();
  const { data: page } = supabase
    ? await supabase
        .from("cms_pages")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle()
    : { data: null };

  if (!page) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <SiteHeader
        portalName={settings.portal_name}
        primaryPhone={settings.phones[0] ?? "09121638807"}
        logoUrl={settings.logo_url}
        navLinks={settings.nav_links}
      />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <article className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-extrabold text-[#0F2D6B] dark:text-white">
            {page.title}
          </h1>
          {page.summary && (
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              {page.summary}
            </p>
          )}
          <div className="mt-6 whitespace-pre-line border-t border-[var(--border)] pt-6 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {page.body}
          </div>
        </article>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}

export default function CustomCmsPage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" />}>
      <CustomCmsPageInner paramsPromise={props.params} />
    </Suspense>
  );
}
