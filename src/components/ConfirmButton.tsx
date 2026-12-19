"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

interface ConfirmButtonProps {
  label?: string;
  confirmText?: string;
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
}

export function ConfirmButton({
  label = "Delete",
  confirmText = "Confirm?",
  onConfirm,
  disabled = false,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);

  if (armed) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={async () => {
            await onConfirm();
            setArmed(false);
          }}
          className="rounded-lg bg-[#DC2626] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
        >
          {confirmText}
        </button>
        <button
          type="button"
          onClick={() => setArmed(false)}
          className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setArmed(true)}
      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:hover:bg-red-950/40"
    >
      <Trash2 className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}
