"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";

interface PrivacyGateProps {
  policyText: string;
  policyVersion: string;
}

export function PrivacyGate({ policyText, policyVersion }: PrivacyGateProps) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function acceptPolicy() {
    if (!checked) {
      setError("Please tick the box to accept the Privacy & Training Policies.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accept_privacy: true }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to record acceptance.");
        return;
      }
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-blue-200 bg-[var(--card)] p-6 shadow-lg sm:p-8 dark:border-blue-900">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Action Required · Version {policyVersion}
          </span>
          <h2 className="text-xl font-extrabold text-[#0F2D6B] dark:text-white">
            Accept Privacy &amp; Training Policies
          </h2>
        </div>
      </div>

      <div className="mt-4 max-h-64 overflow-y-auto whitespace-pre-line rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        {policyText}
      </div>

      {error && (
        <p className="mt-3 text-sm font-semibold text-[#DC2626]">{error}</p>
      )}

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
        />
        <span>
          I have read and agree to the BabaAli Graphics Service Classes Privacy
          &amp; Training Policies.
        </span>
      </label>

      <button
        type="button"
        disabled={saving}
        onClick={acceptPolicy}
        className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-6 text-sm font-bold text-white transition hover:bg-[#B91C1C] disabled:opacity-60"
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>Accept &amp; Continue to Portal</span>
      </button>
    </div>
  );
}
