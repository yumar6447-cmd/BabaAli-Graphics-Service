"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Shield,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface AuthFormProps {
  mode: "login" | "register";
  isConfigured: boolean;
  localDevMode?: boolean;
  adminOnly?: boolean;
}

export function AuthForm({
  mode,
  isConfigured,
  localDevMode = false,
  adminOnly = false,
}: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultNext = adminOnly ? "/admin" : "/portal";
  const nextParam = searchParams.get("next") ?? defaultNext;
  const safeNext =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : defaultNext;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [acceptPolicy, setAcceptPolicy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function fillSample(sampleEmail: string) {
    setEmail(sampleEmail);
    setPassword("BabaAli2026!");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === "register" && !acceptPolicy) {
      setError("Please read and accept the Privacy & Training Policies.");
      return;
    }

    if (!isConfigured) {
      if (!localDevMode) {
        setError(
          "Supabase environment variables are not configured in .env.local yet."
        );
        return;
      }

      setLoading(true);
      try {
        const res = await fetch("/api/auth/local", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: mode,
            email: email.trim(),
            password,
            full_name: fullName.trim(),
            phone: phone.trim(),
            admin_only: adminOnly,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error ?? "Authentication failed.");
          return;
        }
        const target =
          data.role === "admin" && safeNext === "/portal" ? "/admin" : safeNext;
        router.push(target);
        router.refresh();
        return;
      } finally {
        setLoading(false);
      }
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Could not initialize Supabase client.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }

        await fetch("/api/auth/login-log", { method: "POST" }).catch(() => {});
        if (adminOnly) {
          const profRes = await fetch("/api/profile").catch(() => null);
          const profJson = profRes ? await profRes.json().catch(() => ({})) : {};
          if (profJson?.profile?.role !== "admin") {
            await supabase.auth.signOut();
            setError("This account does not have Administrator access.");
            return;
          }
          router.push("/admin");
          router.refresh();
          return;
        }
        router.push(safeNext);
        router.refresh();
        return;
      }

      // Public signup ALWAYS registers as student (enforced by DB trigger)
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            full_name: fullName.trim(),
            phone: phone.trim(),
            accept_privacy: true,
          }),
        }).catch(() => {});
        await fetch("/api/auth/login-log", { method: "POST" }).catch(() => {});
        router.push("/portal");
        router.refresh();
        return;
      }

      setInfo(
        "Account created! Check your email for the confirmation link, then log in."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl sm:p-8">
      <div className="space-y-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
            adminOnly
              ? "bg-red-50 text-[#DC2626] dark:bg-red-950/60 dark:text-red-300"
              : "bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300"
          }`}
        >
          {adminOnly && <Shield className="h-3.5 w-3.5" />}
          <span>
            {adminOnly
              ? "Administrator Access"
              : mode === "login"
              ? "Portal Access"
              : "New Student Account"}
          </span>
        </span>
        <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
          {adminOnly
            ? "Admin Login"
            : mode === "login"
            ? "Sign in to your account"
            : "Register as a Student"}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {adminOnly
            ? "Sign in to edit anything, add Assignments, Assessments, Class Activities, and upload Certificates."
            : mode === "login"
            ? "Students, trainers, and administrators sign in here."
            : "Create your student account to enroll, learn, and earn certificates."}
        </p>
      </div>

      {!isConfigured && localDevMode && mode === "login" && (
        <div className="mt-4 space-y-2 rounded-2xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-[#0F2D6B] dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          <p className="font-extrabold">
            [LOCAL DEV SANDBOX] Quick Fill Sample Accounts
          </p>
          <p className="text-[11px] opacity-90">
            Running locally without Supabase keys. Password:{" "}
            <code>BabaAli2026!</code>
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => fillSample("admin@babaali.local")}
              className="rounded-lg bg-[#DC2626] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#B91C1C]"
            >
              Fill Sample Admin
            </button>
            {!adminOnly && (
              <>
                <button
                  type="button"
                  onClick={() => fillSample("trainer@babaali.local")}
                  className="rounded-lg bg-[#1D4ED8] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#1E40AF]"
                >
                  Sample Trainer
                </button>
                <button
                  type="button"
                  onClick={() => fillSample("student1@babaali.local")}
                  className="rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0F2D6B]"
                >
                  Student 1
                </button>
                <button
                  type="button"
                  onClick={() => fillSample("student2@babaali.local")}
                  className="rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0F2D6B]"
                >
                  Student 2
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {!isConfigured && !localDevMode && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Setup Required:</strong> Add your Supabase keys to{" "}
          <code>.env.local</code> and run the SQL migrations in{" "}
          <code>supabase/migrations/</code> to enable live login.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-[#B91C1C] dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {info && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{info}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {mode === "register" && (
          <>
            <div>
              <label
                htmlFor="full_name"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Full Name
              </label>
              <input
                id="full_name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sample Student 1"
                className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Phone Number (Optional)
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 08000000000"
                className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            Email Address
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-3.5 pr-12 text-sm text-[var(--foreground)] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1.5 top-1 flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {mode === "register" && (
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={acceptPolicy}
              onChange={(e) => setAcceptPolicy(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <span>
              I have read and accept the{" "}
              <Link
                href="/privacy"
                target="_blank"
                className="font-bold text-[#1D4ED8] underline dark:text-blue-400"
              >
                Privacy &amp; Training Policies
              </Link>
              .
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#B91C1C] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>
            {adminOnly
              ? "Sign In as Admin"
              : mode === "login"
              ? "Sign In"
              : "Create Student Account"}
          </span>
        </button>
      </form>

      <div className="mt-6 space-y-2 border-t border-[var(--border)] pt-4 text-center text-sm text-slate-600 dark:text-slate-300">
        {adminOnly ? (
          <div>
            Student or Trainer?{" "}
            <Link
              href="/login"
              className="font-bold text-[#1D4ED8] hover:underline dark:text-blue-400"
            >
              Use Portal Login
            </Link>
          </div>
        ) : mode === "login" ? (
          <>
            <div>
              New student?{" "}
              <Link
                href="/register"
                className="font-bold text-[#1D4ED8] hover:underline dark:text-blue-400"
              >
                Register here
              </Link>
            </div>
            <div className="text-xs">
              Portal Administrator?{" "}
              <Link
                href="/admin/login"
                className="font-bold text-[#DC2626] hover:underline"
              >
                Admin Login →
              </Link>
            </div>
          </>
        ) : (
          <div>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-[#1D4ED8] hover:underline dark:text-blue-400"
            >
              Sign in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
