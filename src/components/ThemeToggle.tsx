"use client";

import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  initialTheme?: "light" | "dark" | "system";
  persistToServer?: boolean;
}

export function ThemeToggle({ persistToServer = false }: ThemeToggleProps) {
  async function toggleTheme() {
    const currentlyDark = document.documentElement.classList.contains("dark");
    const nextDark = !currentlyDark;
    const nextTheme = nextDark ? "dark" : "light";
    document.documentElement.classList.toggle("dark", nextDark);

    try {
      localStorage.setItem("bgsc-theme", nextTheme);
    } catch {
      // ignore storage quota errors
    }

    if (persistToServer) {
      try {
        await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme: nextTheme }),
        });
      } catch {
        // non-blocking
      }
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle color theme"
      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] transition hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400"
      title="Toggle light/dark mode"
    >
      <Moon className="h-5 w-5 dark:hidden" />
      <Sun className="hidden h-5 w-5 dark:block" />
    </button>
  );
}
