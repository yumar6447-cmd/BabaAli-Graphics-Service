import { Suspense } from "react";
import { requireAuth } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getPublicSiteSettings } from "@/lib/site-data";
import { PortalShell } from "@/components/PortalShell";
import { StudentMessagesClient } from "@/components/StudentMessagesClient";
import type { MessageItem, NotificationItem } from "@/lib/types";

async function MessagesContent() {
  const [ctx, settings, supabase] = await Promise.all([
    requireAuth("/portal/messages"),
    getPublicSiteSettings(),
    createServerSupabaseClient(),
  ]);

  const admin = createAdminSupabaseClient();

  let notifications: NotificationItem[] = [];
  let messages: MessageItem[] = [];
  let recipients: { id: string; full_name: string; role: string }[] = [];

  if (supabase) {
    const [nRes, mRes] = await Promise.all([
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", ctx.userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${ctx.userId},recipient_id.eq.${ctx.userId}`)
        .order("created_at", { ascending: false }),
    ]);
    notifications = (nRes.data ?? []) as NotificationItem[];
    messages = (mRes.data ?? []) as MessageItem[];
  }

  if (admin) {
    const { data: staff } = await admin
      .from("profiles")
      .select("id, full_name, email, role")
      .in("role", ctx.profile.role === "student" ? ["admin", "trainer"] : ["admin", "trainer", "student"])
      .neq("id", ctx.userId);
    recipients = (staff ?? []).map((u) => ({
      id: u.id,
      full_name: u.full_name || u.email,
      role: u.role,
    }));
  } else if (supabase) {
    const { data: staffRpc } = await supabase.rpc("list_staff_contacts");
    recipients = ((staffRpc ?? []) as { id: string; full_name: string; role: string }[]).filter(
      (u) => u.id !== ctx.userId
    );
  }

  return (
    <PortalShell profile={ctx.profile} portalName={settings.portal_name}>
      <div className="space-y-4 animate-fade-up">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Inbox
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F2D6B] dark:text-white">
            Messages &amp; Notifications
          </h1>
        </div>
        <StudentMessagesClient
          currentUserId={ctx.userId}
          notifications={notifications}
          messages={messages}
          recipients={recipients}
        />
      </div>
    </PortalShell>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm font-semibold text-[#0F2D6B]">
          Loading messages...
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
