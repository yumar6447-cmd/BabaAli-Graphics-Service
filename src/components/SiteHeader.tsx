"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, Phone } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";
import type { NavLinkItem } from "@/lib/types";

interface SiteHeaderProps {
  portalName?: string;
  primaryPhone?: string;
  logoUrl?: string | null;
  navLinks?: NavLinkItem[];
}

const DEFAULT_LINKS: NavLinkItem[] = [
  { href: "/#classes", label: "10 Classes" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
];

export function SiteHeader({
  portalName = "BabaAli Graphics Service Classes",
  primaryPhone = "09121638807",
  logoUrl = null,
  navLinks,
}: SiteHeaderProps) {
  const [open, setOpen] = useState(false);

  const links = navLinks && navLinks.length > 0 ? navLinks : DEFAULT_LINKS;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <BrandLogo portalName={portalName} logoUrl={logoUrl} />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {links.map((item) => (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              className="inline-flex h-11 items-center rounded-xl px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-[#1D4ED8] dark:text-slate-200 dark:hover:bg-blue-950/60 dark:hover:text-blue-300"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={`tel:${primaryPhone}`}
            className="hidden h-11 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 text-sm font-semibold text-[#0F2D6B] transition hover:bg-blue-100 lg:inline-flex dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200"
          >
            <Phone className="h-4 w-4 text-[#DC2626]" />
            <span>{primaryPhone}</span>
          </a>

          <ThemeToggle />

          <Link
            href="/login"
            className="hidden h-11 items-center justify-center rounded-xl border border-[#1D4ED8] px-4 text-sm font-bold text-[#1D4ED8] transition hover:bg-blue-50 sm:inline-flex dark:border-blue-400 dark:text-blue-300 dark:hover:bg-blue-950/60"
          >
            Log In
          </Link>

          <Link
            href="/register"
            className="hidden h-11 items-center justify-center rounded-xl bg-[#DC2626] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#B91C1C] sm:inline-flex"
          >
            Register
          </Link>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label="Toggle menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--border)] bg-[var(--background)] px-4 py-4 md:hidden animate-fade-up">
          <div className="flex flex-col gap-2">
            {links.map((item) => (
              <Link
                key={`${item.href}-${item.label}`}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex h-11 items-center rounded-xl px-3 text-base font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#1D4ED8] dark:text-slate-100 dark:hover:bg-blue-950/60"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex h-11 items-center justify-center rounded-xl border border-[#1D4ED8] font-bold text-[#1D4ED8] dark:border-blue-400 dark:text-blue-300"
              >
                Log In
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="flex h-11 items-center justify-center rounded-xl bg-[#DC2626] font-bold text-white"
              >
                Register
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
