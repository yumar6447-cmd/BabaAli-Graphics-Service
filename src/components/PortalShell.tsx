"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Camera,
  ClipboardCheck,
  CreditCard,
  FileText,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Search,
  Shield,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

interface PortalShellProps {
  profile: Profile;
  portalName: string;
  children: React.ReactNode;
}

const STUDENT_MENU = [
  { href: "/portal", label: "Home", icon: Home },
  { href: "/portal/courses", label: "Courses", icon: BookOpen },
  { href: "/portal/activities", label: "Class Activities", icon: Camera },
  {
    href: "/portal/assessments",
    label: "Class Assessment",
    icon: ClipboardCheck,
  },
  { href: "/portal/assignments", label: "Assignments", icon: FileText },
  { href: "/portal/certificates", label: "Certificates", icon: Award },
  { href: "/portal/sections", label: "Sections", icon: Layers },
  { href: "/portal/calendar", label: "Calendar", icon: Calendar },
  {
    href: "/portal/messages",
    label: "Messages & Notifications",
    icon: Bell,
  },
  { href: "/portal/payments", label: "Payments", icon: CreditCard },
  { href: "/portal/profile", label: "Profile & Help", icon: UserCircle },
];

const ADMIN_MENU = [
  { href: "/admin", label: "Admin Overview", icon: LayoutDashboard },
  { href: "/admin/classwork", label: "Activities, Quizzes & Assignments", icon: ClipboardCheck },
  { href: "/admin/certificates", label: "Upload Certificates", icon: Award },
  { href: "/admin/academics", label: "Courses, Lessons, Sections & Events", icon: BookOpen },
  { href: "/admin/site", label: "Edit Site, Colors, Pages & Policy", icon: Palette },
  { href: "/admin/users", label: "Users & Trainers", icon: Shield },
];

export function PortalShell({
  profile,
  portalName,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  async function handleSignOut() {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      await fetch("/api/auth/local", { method: "DELETE" }).catch(() => {});
    }
    router.push("/login");
    router.refresh();
  }

  const roleBadgeClass =
    profile.role === "admin"
      ? "bg-[#DC2626] text-white"
      : profile.role === "trainer"
      ? "bg-amber-500 text-slate-950"
      : "bg-blue-100 text-[#0F2D6B] dark:bg-blue-900 dark:text-blue-100";

  const visibleStudentMenu = STUDENT_MENU.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const visibleAdminMenu = ADMIN_MENU.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-4">
        <div className="px-2">
          <BrandLogo portalName={portalName} compact inverted />
        </div>

        <div className="rounded-2xl bg-white/10 p-3 text-white">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-bold">
              {profile.full_name || profile.email}
            </p>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${roleBadgeClass}`}
            >
              {profile.role}
            </span>
          </div>
          {profile.student_code && (
            <p className="mt-1 font-mono text-[11px] text-blue-200">
              ID: {profile.student_code}
            </p>
          )}
        </div>

        {profile.role === "admin" && (
          <nav
            aria-label="Admin Studio menu"
            className="space-y-1 border-b border-white/15 pb-3"
          >
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-red-300">
              Admin Studio (Edit Anything)
            </p>
            {visibleAdminMenu.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-xs font-bold transition ${
                    active
                      ? "bg-[#DC2626] text-white shadow-sm"
                      : "text-blue-100 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {(profile.role === "trainer" || profile.role === "admin") && (
          <div className="space-y-1 border-b border-white/15 pb-3">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-blue-200">
              Trainer Tools
            </p>
            <Link
              href="/trainer"
              onClick={() => setDrawerOpen(false)}
              className={`flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-xs font-bold transition ${
                pathname.startsWith("/trainer")
                  ? "bg-[#DC2626] text-white"
                  : "text-blue-100 hover:bg-white/10"
              }`}
            >
              <Users className="h-4 w-4 shrink-0" />
              <span>Trainer Console</span>
            </Link>
          </div>
        )}

        <nav aria-label="Student portal menu" className="space-y-1">
          <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-blue-200">
            Student Menu
          </p>
          {visibleStudentMenu.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/portal"
                ? pathname === "/portal"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-sm font-semibold transition ${
                  active
                    ? "bg-[#DC2626] text-white shadow-sm"
                    : "text-blue-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        className="mt-6 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 text-sm font-bold text-white transition hover:bg-[#DC2626]"
      >
        <LogOut className="h-4 w-4" />
        <span>Sign Out</span>
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--surface)]">
      {/* Desktop Blue Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto bg-[#0F2D6B] p-4 lg:flex">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col overflow-y-auto bg-[#0F2D6B] p-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="mb-2 ml-auto inline-flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--background)]/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchQuery.trim()) {
                  router.push(
                    `/portal/search?q=${encodeURIComponent(searchQuery.trim())}`
                  );
                }
              }}
              className="relative hidden sm:block"
            >
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search portal (Enter)..."
                aria-label="Search portal"
                className="h-10 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--foreground)] focus:border-[#1D4ED8] focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/portal/messages"
              aria-label="Messages and notifications"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[#0F2D6B] hover:border-[#1D4ED8] dark:text-blue-300"
            >
              <Bell className="h-5 w-5" />
            </Link>
            <Link
              href="/contact"
              className="hidden h-11 items-center rounded-xl border border-[var(--border)] px-3 text-xs font-bold text-[#0F2D6B] hover:bg-blue-50 sm:inline-flex dark:text-blue-300 dark:hover:bg-blue-950/50"
            >
              Help &amp; Contact
            </Link>
            <ThemeToggle initialTheme={profile.theme} persistToServer />
            <Link
              href="/portal/profile"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1D4ED8] px-3.5 text-xs font-bold text-white hover:bg-[#1E40AF]"
            >
              <UserCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[var(--border)] bg-[var(--background)] px-1 py-1.5 lg:hidden"
      >
        <Link
          href="/portal"
          className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-2 text-[11px] font-bold ${
            pathname === "/portal"
              ? "text-[#DC2626]"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Home</span>
        </Link>
        <Link
          href="/portal/courses"
          className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-2 text-[11px] font-bold ${
            pathname.startsWith("/portal/courses")
              ? "text-[#DC2626]"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <BookOpen className="h-5 w-5" />
          <span>Courses</span>
        </Link>
        {profile.role === "admin" ? (
          <Link
            href="/admin"
            className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-2 text-[11px] font-bold ${
              pathname.startsWith("/admin")
                ? "text-[#DC2626]"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            <Shield className="h-5 w-5" />
            <span>Admin</span>
          </Link>
        ) : (
          <Link
            href="/portal/assignments"
            className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-2 text-[11px] font-bold ${
              pathname.startsWith("/portal/assignments")
                ? "text-[#DC2626]"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            <FileText className="h-5 w-5" />
            <span>Tasks</span>
          </Link>
        )}
        <Link
          href="/portal/certificates"
          className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-2 text-[11px] font-bold ${
            pathname.startsWith("/portal/certificates")
              ? "text-[#DC2626]"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <Award className="h-5 w-5" />
          <span>Certs</span>
        </Link>
        <Link
          href="/portal/profile"
          className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-2 text-[11px] font-bold ${
            pathname.startsWith("/portal/profile")
              ? "text-[#DC2626]"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <UserCircle className="h-5 w-5" />
          <span>Profile</span>
        </Link>
      </nav>
    </div>
  );
}
