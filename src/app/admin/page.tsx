import { Suspense } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Palette,
  Shield,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import type { AdminActivityLogItem } from "@/lib/types";

async function AdminOverviewContent() {
  const [ctx, settings] = await Promise.all([
    requireRole(["admin"], "/admin"),
    getPublicSiteSettings(),
  ]);

  const admin = await createPrivilegedSupabaseClient();

  let counts = {
    courses: 10,
    users: 0,
    activities: 0,
    assessments: 0,
    assignments: 0,
    certificates: 0,
  };
  let logs: AdminActivityLogItem[] = [];

  if (admin) {
    const [cRes, uRes, actRes, asmRes, asgRes, certRes, logRes] =
      await Promise.all([
        admin.from("courses").select("id", { count: "exact", head: true }),
        admin.from("profiles").select("id", { count: "exact", head: true }),
        admin.from("activities").select("id", { count: "exact", head: true }),
        admin.from("assessments").select("id", { count: "exact", head: true }),
        admin.from("assignments").select("id", { count: "exact", head: true }),
        admin.from("certificates").select("id", { count: "exact", head: true }),
        admin
          .from("admin_activity_log")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(12),
      ]);
    counts = {
      courses: cRes.count ?? 10,
      users: uRes.count ?? 0,
      activities: actRes.count ?? 0,
      assessments: asmRes.count ?? 0,
      assignments: asgRes.count ?? 0,
      certificates: certRes.count ?? 0,
    };
    logs = (logRes.data ?? []) as AdminActivityLogItem[];
  }

  const tools = [
    {
      href: "/admin/classwork",
      icon: ClipboardCheck,
      title: "Add Class Activities, Assessments & Assignments",
      desc: "Create, publish, hide, delete, and grade practical photo activities, quizzes, and file assignments.",
      stat: `${counts.activities} activities · ${counts.assessments} quizzes · ${counts.assignments} assignments`,
      accent: "bg-[#DC2626] text-white",
    },
    {
      href: "/admin/certificates",
      icon: Award,
      title: "Upload & Manage Certificates",
      desc: "Upload PDF or image certificates for any student and course with unique QR verification codes.",
      stat: `${counts.certificates} issued`,
      accent: "bg-[#1D4ED8] text-white",
    },
    {
      href: "/admin/academics",
      icon: BookOpen,
      title: "Courses, Fees, Lessons, Sections & Events",
      desc: "Edit the 10 classes, sample fees, lesson videos/notes, batch timetables, announcements, and attendance.",
      stat: `${counts.courses} courses`,
      accent: "bg-[#0F2D6B] text-white",
    },
    {
      href: "/admin/site",
      icon: Palette,
      title: "No-Code Site & Content Editor",
      desc: "Edit portal name, logo, blue/red colours, contacts, menus, pages, FAQ, and Privacy & Policies with preview.",
      stat: "Live Preview Ready",
      accent: "bg-[#DC2626] text-white",
    },
    {
      href: "/admin/users",
      icon: Users,
      title: "Users, Trainers & Roles",
      desc: "Create Trainer accounts, assign them to specific courses, and manage student accounts.",
      stat: `${counts.users} accounts`,
      accent: "bg-[#1D4ED8] text-white",
    },
  ];

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-6 animate-fade-up">
        <div className="rounded-3xl bg-gradient-to-r from-[#0F2D6B] to-[#1D4ED8] p-6 text-white shadow-md sm:p-8">
          <span className="inline-block rounded-full bg-[#DC2626] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
            Full Admin Control
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Admin Studio · Edit Anything
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-blue-100">
            Manage class activities, assessments, assignments, certificates,
            courses, users, and every public page without touching code.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[#1D4ED8] hover:shadow-md"
              >
                <div>
                  <div
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${tool.accent}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold text-[#0F2D6B] group-hover:text-[#1D4ED8] dark:text-white">
                    {tool.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {tool.desc}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs font-bold">
                  <span className="text-slate-500">{tool.stat}</span>
                  <span className="text-[#DC2626]">Open →</span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
            <Shield className="h-5 w-5 text-[#DC2626]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Recent Admin Activity Log
            </h2>
          </div>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">No logged actions yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--border)] text-xs">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <span className="font-semibold text-[#0F2D6B] dark:text-white">
                    {log.action} · {log.target_type}
                  </span>
                  <span className="font-mono text-slate-500">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PortalShell>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading Admin Studio...
        </div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
