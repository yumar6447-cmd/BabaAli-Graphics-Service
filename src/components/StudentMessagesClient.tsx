"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, CheckCircle2, Mail, Send } from "lucide-react";
import type { MessageItem, NotificationItem } from "@/lib/types";

interface StaffRecipient {
  id: string;
  full_name: string;
  role: string;
}

export function StudentMessagesClient({
  currentUserId,
  notifications,
  messages,
  recipients,
}: {
  currentUserId: string;
  notifications: NotificationItem[];
  messages: MessageItem[];
  recipients: StaffRecipient[];
}) {
  const router = useRouter();
  const [recipientId, setRecipientId] = useState(recipients[0]?.id ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function markAllRead() {
    await fetch("/api/student/comms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_notifications_read" }),
    });
    router.refresh();
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/student/comms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send_message",
        recipient_id: recipientId,
        subject,
        body,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Failed to send message.");
      return;
    }
    setSubject("");
    setBody("");
    setMsg("Message sent!");
    router.refresh();
  }

  const nameOf = (id: string) => {
    if (id === currentUserId) return "You";
    const found = recipients.find((r) => r.id === id);
    return found ? `${found.full_name} (${found.role})` : "User";
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-[#B91C1C]">
          {err}
        </div>
      )}

      {/* Notifications */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#DC2626]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Notifications ({notifications.filter((n) => !n.is_read).length}{" "}
              unread)
            </h2>
          </div>
          {notifications.some((n) => !n.is_read) && (
            <button
              type="button"
              onClick={markAllRead}
              className="text-xs font-bold text-[#1D4ED8] hover:underline"
            >
              Mark all as read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500">No notifications yet.</p>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <Link
                key={n.id}
                href={n.link || "/portal"}
                className={`block rounded-xl border p-3.5 transition ${
                  n.is_read
                    ? "border-[var(--border)] bg-[var(--surface)]"
                    : "border-blue-200 bg-blue-50/70 dark:border-blue-900 dark:bg-blue-950/40"
                }`}
              >
                <div className="flex justify-between gap-2">
                  <p className="text-sm font-bold text-[#0F2D6B] dark:text-white">
                    {n.title}
                  </p>
                  <span className="text-[11px] text-slate-500">
                    {new Date(n.created_at).toLocaleDateString()}
                  </span>
                </div>
                {n.body && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {n.body}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Direct Messages */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={sendMessage}
          className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Message Trainer / Admin
            </h2>
          </div>

          <select
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
          >
            {recipients.map((r) => (
              <option key={r.id} value={r.id}>
                {r.full_name} ({r.role})
              </option>
            ))}
          </select>

          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
          />

          <textarea
            required
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your message..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm"
          />

          <button
            type="submit"
            disabled={!recipientId}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>Send Message</span>
          </button>
        </form>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3 lg:col-span-7">
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Message Inbox ({messages.length})
          </h2>
          {messages.length === 0 ? (
            <p className="text-sm text-slate-500">No messages yet.</p>
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1"
                >
                  <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                    <span>
                      From: <strong>{nameOf(m.sender_id)}</strong> →{" "}
                      <strong>{nameOf(m.recipient_id)}</strong>
                    </span>
                    <span>{new Date(m.created_at).toLocaleString()}</span>
                  </div>
                  <p className="font-bold text-[#0F2D6B] dark:text-white">
                    {m.subject}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {m.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
