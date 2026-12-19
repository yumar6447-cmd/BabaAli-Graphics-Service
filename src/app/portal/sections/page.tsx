import { Suspense } from "react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { SectionsTimetableClient } from "@/components/SectionsTimetableClient";

async function SectionsContent() {
  const [ctx, settings, supabase] = await Promise.all([
    requireAuth("/portal/sections"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  let rows: {
    id: string;
    course_title: string;
    name: string;
    schedule_text: string;
    room_or_mode: string;
    start_date: string | null;
    end_date: string | null;
    capacity: number;
    enrolled: boolean;
  }[] = [];

  if (supabase) {
    const [{ data: sections }, { data: courses }, { data: enrollments }] =
      await Promise.all([
        supabase.from("sections").select("*").eq("is_published", true),
        supabase.from("courses").select("id, title"),
        supabase
          .from("enrollments")
          .select("course_id, section_id")
          .eq("student_id", ctx.userId),
      ]);

    const courseMap = new Map((courses ?? []).map((c) => [c.id, c.title]));
    rows = (sections ?? []).map((s) => ({
      id: s.id,
      course_title: courseMap.get(s.course_id) ?? "Class",
      name: s.name,
      schedule_text: s.schedule_text,
      room_or_mode: s.room_or_mode,
      start_date: s.start_date,
      end_date: s.end_date,
      capacity: s.capacity,
      enrolled: Boolean(
        (enrollments ?? []).find(
          (e) => e.section_id === s.id || e.course_id === s.course_id
        )
      ),
    }));
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Class Groups &amp; Batches
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Sections &amp; Timetable
          </h1>
        </div>
        <SectionsTimetableClient
          sections={rows}
          portalName={settings.portal_name}
          studentName={ctx.profile.full_name || ctx.email}
        />
      </div>
    </PortalShell>
  );
}

export default function SectionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading sections...
        </div>
      }
    >
      <SectionsContent />
    </Suspense>
  );
}
