import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { formatPhoneToWhatsApp } from "@/lib/courses-catalog";
import type { SiteSettings } from "@/lib/types";

interface SiteFooterProps {
  settings: SiteSettings;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const whatsappUrl = `https://wa.me/${formatPhoneToWhatsApp(
    settings.whatsapp_number || settings.phones[0] || "09121638807"
  )}`;

  return (
    <footer className="mt-auto border-t border-blue-900/40 bg-[#0F2D6B] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="space-y-4">
          <BrandLogo portalName={settings.portal_name} inverted />
          <p className="max-w-sm text-sm leading-relaxed text-blue-100">
            {settings.tagline}
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-red-300">
            Training Portal Links
          </h2>
          <ul className="space-y-2 text-sm text-blue-100">
            <li>
              <Link href="/#classes" className="hover:text-white hover:underline">
                Browse 10 Classes
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white hover:underline">
                Student &amp; Trainer Login
              </Link>
            </li>
            <li>
              <Link href="/admin/login" className="hover:text-white hover:underline">
                Admin Login
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-white hover:underline">
                Student Registration
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-white hover:underline">
                Frequently Asked Questions
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-white hover:underline">
                Privacy &amp; Training Policies
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-red-300">
            Direct Support &amp; Contacts
          </h2>
          <div className="space-y-2.5 text-sm">
            {settings.phones.map((phone) => (
              <a
                key={phone}
                href={`tel:${phone}`}
                className="flex items-center gap-2 text-blue-100 hover:text-white"
              >
                <Phone className="h-4 w-4 text-[#EF4444]" />
                <span>{phone}</span>
              </a>
            ))}
            <a
              href={`mailto:${settings.email}`}
              className="flex items-center gap-2 text-blue-100 hover:text-white"
            >
              <Mail className="h-4 w-4 text-[#EF4444]" />
              <span className="break-all">{settings.email}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-blue-200">
        © 2026 {settings.portal_name}. Practical Skills Training Portal.
      </div>
    </footer>
  );
}
