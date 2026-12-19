"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  FilePlus2,
  Loader2,
  Palette,
  Plus,
  Shield,
  Trash2,
} from "lucide-react";
import { ConfirmButton } from "./ConfirmButton";
import type {
  AdminActivityLogItem,
  CmsPageItem,
  FaqItem,
  NavLinkItem,
  SiteSettings,
} from "@/lib/types";

interface AdminSiteEditorClientProps {
  initialSettings: SiteSettings;
  initialPages: CmsPageItem[];
  logs: AdminActivityLogItem[];
}

export function AdminSiteEditorClient({
  initialSettings,
  initialPages,
  logs,
}: AdminSiteEditorClientProps) {
  const router = useRouter();

  const [portalName, setPortalName] = useState(initialSettings.portal_name);
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [heroTitle, setHeroTitle] = useState(
    initialSettings.hero_title ?? initialSettings.portal_name
  );
  const [heroSubtitle, setHeroSubtitle] = useState(
    initialSettings.hero_subtitle ?? initialSettings.tagline
  );
  const [phones, setPhones] = useState<string[]>(initialSettings.phones);
  const [email, setEmail] = useState(initialSettings.email);
  const [whatsapp, setWhatsapp] = useState(initialSettings.whatsapp_number);
  const [contactHours, setContactHours] = useState(
    initialSettings.contact_hours ??
      "Monday – Saturday: 9:00 AM – 5:00 PM [SAMPLE]"
  );
  const [primaryBlue, setPrimaryBlue] = useState(initialSettings.primary_blue);
  const [primaryRed, setPrimaryRed] = useState(initialSettings.primary_red);
  const [logoUrl, setLogoUrl] = useState<string | null>(
    initialSettings.logo_url
  );
  const [privacyVersion, setPrivacyVersion] = useState(
    initialSettings.privacy_version
  );
  const [privacyText, setPrivacyText] = useState(
    initialSettings.privacy_policy_text
  );
  const [navLinks, setNavLinks] = useState<NavLinkItem[]>(
    initialSettings.nav_links ?? [
      { label: "10 Classes", href: "/#classes" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy", href: "/privacy" },
    ]
  );
  const [faqs, setFaqs] = useState<FaqItem[]>(initialSettings.faqs);

  const [pageTitle, setPageTitle] = useState("");
  const [pageSlug, setPageSlug] = useState("");
  const [pageSummary, setPageSummary] = useState("");
  const [pageBody, setPageBody] = useState("");

  const [showPreview, setShowPreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function uploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("bucket", "site-assets");
      fd.append("photoOnly", "true");
      fd.append("file", file);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Logo upload failed.");
        return;
      }
      setLogoUrl(data.url);
    } finally {
      setUploadingLogo(false);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/site", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portal_name: portalName,
          tagline,
          hero_title: heroTitle,
          hero_subtitle: heroSubtitle,
          phones: phones.map((p) => p.trim()).filter(Boolean),
          email,
          whatsapp_number: whatsapp,
          contact_hours: contactHours,
          primary_blue: primaryBlue,
          primary_red: primaryRed,
          logo_url: logoUrl,
          privacy_version: privacyVersion,
          privacy_policy_text: privacyText,
          nav_links: navLinks.filter((l) => l.label.trim() && l.href.trim()),
          faqs: faqs.filter((f) => f.q.trim() && f.a.trim()),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to save site settings.");
        return;
      }
      setFeedback("Site settings published successfully!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function saveCustomPage(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/site", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "cms_page",
          page: {
            title: pageTitle,
            slug: pageSlug || pageTitle,
            summary: pageSummary,
            body: pageBody,
            is_published: true,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save page.");
        return;
      }
      setPageTitle("");
      setPageSlug("");
      setPageSummary("");
      setPageBody("");
      setFeedback("Custom page created!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function deletePage(pageId: string) {
    await fetch(`/api/admin/site?pageId=${encodeURIComponent(pageId)}`, {
      method: "DELETE",
    });
    setFeedback("Custom page deleted.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowPreview((p) => !p)}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#1D4ED8] bg-blue-50 px-4 text-sm font-bold text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300"
        >
          <Eye className="h-4 w-4" />
          <span>{showPreview ? "Hide Live Preview" : "Show Live Preview"}</span>
        </button>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Live Preview Banner */}
      {showPreview && (
        <div className="overflow-hidden rounded-2xl border-2 border-dashed border-[#1D4ED8] bg-[var(--card)] shadow-sm">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold uppercase text-[#1D4ED8]">
            <span>Live Brand &amp; Header Preview</span>
            <span>{phones.join(" · ")}</span>
          </div>
          <div
            className="p-6 text-white"
            style={{
              background: `linear-gradient(135deg, ${primaryBlue}, #0F2D6B)`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt="Logo preview"
                    className="h-12 w-12 rounded-xl bg-white object-contain p-1"
                  />
                )}
                <div>
                  <h2 className="text-xl font-extrabold">{heroTitle}</h2>
                  <p className="text-xs text-blue-100">{heroSubtitle}</p>
                </div>
              </div>
              <span
                className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                style={{ backgroundColor: primaryRed }}
              >
                Sample Action Button
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-blue-100">
              {navLinks.map((n, idx) => (
                <span
                  key={idx}
                  className="rounded-lg bg-white/10 px-2.5 py-1 font-semibold"
                >
                  {n.label} ({n.href})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Site Settings Form */}
      <form
        onSubmit={saveSettings}
        className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-6"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
          <Palette className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Brand, Logo, Colours, Contacts &amp; Menus
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Portal Name
            </label>
            <input
              value={portalName}
              onChange={(e) => setPortalName(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Tagline
            </label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Hero Headline
            </label>
            <input
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Hero Subtitle
            </label>
            <input
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Primary Blue (Structure)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryBlue}
                onChange={(e) => setPrimaryBlue(e.target.value)}
                className="h-11 w-14 rounded-lg border border-[var(--border)]"
              />
              <input
                value={primaryBlue}
                onChange={(e) => setPrimaryBlue(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Primary Red (Actions)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryRed}
                onChange={(e) => setPrimaryRed(e.target.value)}
                className="h-11 w-14 rounded-lg border border-[var(--border)]"
              />
              <input
                value={primaryRed}
                onChange={(e) => setPrimaryRed(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Upload Custom Logo (PNG/JPG/WEBP)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={uploadLogo}
              className="block w-full text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#1D4ED8]"
            />
            {uploadingLogo && (
              <p className="mt-1 text-xs text-[#1D4ED8]">Uploading logo...</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Phone Numbers (comma-separated)
            </label>
            <input
              value={phones.join(", ")}
              onChange={(e) =>
                setPhones(e.target.value.split(",").map((s) => s.trim()))
              }
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              WhatsApp Number (intl format)
            </label>
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Support Hours
            </label>
            <input
              value={contactHours}
              onChange={(e) => setContactHours(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>
        </div>

        {/* Navigation Menu Links */}
        <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F2D6B] dark:text-white">
              Header Menu Links
            </h3>
            <button
              type="button"
              onClick={() =>
                setNavLinks((prev) => [...prev, { label: "New Link", href: "/" }])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Menu Item</span>
            </button>
          </div>
          <div className="space-y-2">
            {navLinks.map((item, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12">
                <input
                  value={item.label}
                  onChange={(e) =>
                    setNavLinks((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, label: e.target.value } : row
                      )
                    )
                  }
                  placeholder="Label"
                  className="h-10 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-xs font-semibold sm:col-span-5"
                />
                <input
                  value={item.href}
                  onChange={(e) =>
                    setNavLinks((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, href: e.target.value } : row
                      )
                    )
                  }
                  placeholder="/path"
                  className="h-10 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-xs font-mono sm:col-span-6"
                />
                <button
                  type="button"
                  onClick={() =>
                    setNavLinks((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-red-200 text-[#DC2626] sm:col-span-1"
                  aria-label="Remove menu item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Editor */}
        <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F2D6B] dark:text-white">
              FAQ Items ({faqs.length})
            </h3>
            <button
              type="button"
              onClick={() =>
                setFaqs((prev) => [...prev, { q: "", a: "" }])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add FAQ</span>
            </button>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3"
              >
                <div className="flex gap-2">
                  <input
                    value={faq.q}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, q: e.target.value } : row
                        )
                      )
                    }
                    placeholder="Question"
                    className="h-10 flex-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFaqs((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-red-200 text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={faq.a}
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, a: e.target.value } : row
                      )
                    )
                  }
                  placeholder="Answer"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Privacy & Policy Text */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-extrabold text-[#0F2D6B] dark:text-white">
              Privacy &amp; Training Policy Text
            </label>
            <input
              value={privacyVersion}
              onChange={(e) => setPrivacyVersion(e.target.value)}
              placeholder="Version e.g. 2026.2"
              className="h-9 w-32 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 text-xs font-mono"
            />
          </div>
          <textarea
            rows={6}
            value={privacyText}
            onChange={(e) => setPrivacyText(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#DC2626] px-6 text-sm font-bold text-white shadow-sm hover:bg-[#B91C1C] disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Publish Site Changes</span>
        </button>
      </form>

      {/* Custom Pages */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={saveCustomPage}
          className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <FilePlus2 className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Create Custom Page
            </h2>
          </div>
          <input
            required
            value={pageTitle}
            onChange={(e) => setPageTitle(e.target.value)}
            placeholder="Page Title (e.g. Training Rules)"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
          />
          <input
            value={pageSlug}
            onChange={(e) => setPageSlug(e.target.value)}
            placeholder="URL slug (e.g. training-rules)"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 font-mono text-xs"
          />
          <input
            value={pageSummary}
            onChange={(e) => setPageSummary(e.target.value)}
            placeholder="Short summary"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
          />
          <textarea
            rows={4}
            value={pageBody}
            onChange={(e) => setPageBody(e.target.value)}
            placeholder="Page content..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="h-11 rounded-xl bg-[#1D4ED8] px-5 text-sm font-bold text-white"
          >
            Publish Custom Page
          </button>
        </form>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3 lg:col-span-7">
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Custom CMS Pages ({initialPages.length})
          </h2>
          {initialPages.length === 0 ? (
            <p className="text-sm text-slate-500">No custom pages yet.</p>
          ) : (
            initialPages.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <div>
                  <p className="font-bold text-[#0F2D6B] dark:text-white">
                    {p.title}
                  </p>
                  <Link
                    href={`/p/${p.slug}`}
                    target="_blank"
                    className="font-mono text-xs text-[#1D4ED8] hover:underline"
                  >
                    /p/{p.slug}
                  </Link>
                </div>
                <ConfirmButton onConfirm={() => deletePage(p.id)} />
              </div>
            ))
          )}
        </div>
      </div>

      {/* Activity Log */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
          <Shield className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            Admin Activity Log
          </h2>
        </div>
        <ul className="divide-y divide-[var(--border)] text-xs">
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2"
            >
              <span className="font-semibold">
                {log.action} · {log.target_type}
              </span>
              <span className="font-mono text-slate-500">
                {new Date(log.created_at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
