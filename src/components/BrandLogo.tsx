import Link from "next/link";

interface BrandLogoProps {
  portalName?: string;
  logoUrl?: string | null;
  compact?: boolean;
  inverted?: boolean;
}

export function BrandLogo({
  portalName = "BabaAli Graphics Service Classes",
  logoUrl = null,
  compact = false,
  inverted = false,
}: BrandLogoProps) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
    >
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt={portalName}
          className="h-10 w-10 shrink-0 rounded-xl bg-white object-contain p-0.5 shadow-sm ring-2 ring-[#DC2626]/90"
        />
      ) : (
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1D4ED8] text-white shadow-sm ring-2 ring-[#DC2626]/90">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path d="M4 19V5h6.5a3.5 3.5 0 0 1 0 7H4" />
            <path d="M4 12h7.2a3.5 3.5 0 0 1 0 7H4" />
            <circle cx="18" cy="7" r="2.2" fill="#DC2626" stroke="none" />
          </svg>
        </span>
      )}
      <span className="flex flex-col leading-tight">
        <span
          className={`text-sm font-extrabold tracking-tight sm:text-base ${
            inverted ? "text-white" : "text-[#0F2D6B] dark:text-white"
          }`}
        >
          {compact ? "BabaAli Classes" : portalName}
        </span>
        <span
          className={`text-[11px] font-semibold uppercase tracking-wider ${
            inverted ? "text-blue-200" : "text-[#DC2626] dark:text-red-400"
          }`}
        >
          Student Training Portal
        </span>
      </span>
    </Link>
  );
}
