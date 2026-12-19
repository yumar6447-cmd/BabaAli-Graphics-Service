import { Suspense } from "react";
import { Calendar as CalendarIcon, Clock, MapPin } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";

async function CalendarContent() {
  const [ctx, settings, supabase] = await Promise.all([
    requireAuth("/portal/calendar"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  const timeline: {
    id: string;
    kind: string;
    title: string;
    date: string;
    meta: string;
  }[] = [];

  if (supabase) {
    const [{ data: events }, { data: activities }, { data: assignments }, { data: assessments }] =
      await Promise.all([
        supabase
          .from("events")
          .select("*")
          .eq("is_published", true)
          .order("starts_at", { ascending: true }),
        supabase
          .from("activities")
          .select("id, title, due_date")
          .eq("is_published", true)
          .not("due_date", "is", null),
        supabase
          .from("assignments")
          .select("id, title, due_date")
          .eq("is_published", true)
          .not("due_date", "is", null),
        supabase
          .from("assessments")
          .select("id, title, due_date")
          .eq("is_published", true)
          .not("due_date", "is", null),
      ]);

    for (const ev of events ?? []) {
      timeline.push({
        id: `ev-${ev.id}`,
        kind: ev.event_type,
        title: ev.title,
        date: ev.starts_at,
        meta: ev.location,
      });
    }
    for (const a of activities ?? []) {
      if (a.due_date) {
        timeline.push({
          id: `act-${a.id}`,
          kind: "activity deadline",
          title: a.title,
          date: a.due_date,
          meta: "Class Activity photo due",
        });
      }
    }
    for (const a of assignments ?? []) {
      if (a.due_date) {
        timeline.push({
          id: `asg-${a.id}`,
          kind: "assignment deadline",
          title: a.title,
          date: a.due_date,
          meta: "Assignment submission due",
        });
      }
    }
    for (const a of assessments ?? []) {
      if (a.due_date) {
        timeline.push({
          id: `asm-${a.id}`,
          kind: "assessment deadline",
          title: a.title,
          date: a.due_date,
          meta: "Quiz / Test deadline",
        });
      }
    }
    timeline.sort(
      (x, y) => new Date(x.date).getTime() - new Date(y.date).getTime()
    );
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Schedule &amp; Deadlines
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Training Calendar
          </h1>
        </div>

        {timeline.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center text-sm text-slate-500">
            No upcoming events or deadlines yet.
          </div>
        ) : (
          <div className="space-y-3">
            {timeline.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#DC2626]">
                    <CalendarIcon className="h-3 w-3" />
                    <span>{item.kind}</span>
                  </span>
                  <h2 className="text-base font-extrabold text-[#0F2D6B] dark:text-white">
                    {item.title}
                  </h2>
                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{item.meta}</span>
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{new Date(item.date).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}

export default function CalendarPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading calendar...
        </div>
      }
    >
      <CalendarContent />
    </Suspense>
  );
}
