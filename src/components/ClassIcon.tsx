import React from "react";

interface ClassIconProps {
  iconKey: string;
  className?: string;
}

/**
 * Renders a distinct, lightweight inline SVG icon for each of the 10
 * BabaAli Graphics Service Classes so pages load fast even on slow networks.
 */
export function ClassIcon({ iconKey, className = "w-7 h-7" }: ClassIconProps) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (iconKey) {
    case "paper-bag":
      return (
        <svg {...common}>
          <path d="M6 8h12l1.2 12H4.8L6 8z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          <path d="M9 13h6" />
        </svg>
      );
    case "graphics-design":
      return (
        <svg {...common}>
          <path d="M12 3l7 10-4.5 5.5h-5L5 13 12 3z" />
          <path d="M12 3v8" />
          <circle cx="12" cy="12" r="1.5" />
          <path d="M8.5 21h7" />
        </svg>
      );
    case "keyholder":
      return (
        <svg {...common}>
          <circle cx="8.5" cy="9.5" r="4.5" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="M12.2 12.2L20 20" />
          <path d="M16.5 16.5l2-2" />
          <path d="M18.5 18.5l2-2" />
        </svg>
      );
    case "frame":
      return (
        <svg {...common}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
          <rect x="7" y="8" width="10" height="8" rx="0.5" />
          <path d="M7 14l2.8-2.8 2.2 2 2-1.8 3 2.6" />
        </svg>
      );
    case "custom-box":
      return (
        <svg {...common}>
          <path d="M12 3l8 4.2v9.6L12 21l-8-4.2V7.2L12 3z" />
          <path d="M12 12l8-4.8" />
          <path d="M12 12v9" />
          <path d="M12 12L4 7.2" />
          <path d="M8 5.1l8 4.2" />
        </svg>
      );
    case "medal":
      return (
        <svg {...common}>
          <path d="M7.5 3h9l-2 5.5h-5L7.5 3z" />
          <circle cx="12" cy="15" r="5" />
          <path d="M12 12.6l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.3.8-1.6z" />
        </svg>
      );
    case "award":
      return (
        <svg {...common}>
          <path d="M8 4h8v6a4 4 0 0 1-8 0V4z" />
          <path d="M8 6H5a2 2 0 0 0 0 4h3" />
          <path d="M16 6h3a2 2 0 0 1 0 4h-3" />
          <path d="M12 14v4" />
          <path d="M8.5 20h7" />
        </svg>
      );
    case "screen-printing":
      return (
        <svg {...common}>
          <rect x="4" y="3.5" width="16" height="14" rx="1.5" />
          <path d="M6.5 9h11" />
          <path d="M8 6.5l8 5" />
          <path d="M7 20.5h10" />
          <path d="M12 17.5v3" />
        </svg>
      );
    case "jotter":
      return (
        <svg {...common}>
          <rect x="6" y="3.5" width="13" height="17" rx="1.5" />
          <path d="M4.5 7h3" />
          <path d="M4.5 11h3" />
          <path d="M4.5 15h3" />
          <path d="M10 9h5.5" />
          <path d="M10 13h5.5" />
        </svg>
      );
    case "typing-printing":
    default:
      return (
        <svg {...common}>
          <path d="M7 8V4h10v4" />
          <rect x="4" y="8" width="16" height="8" rx="1.5" />
          <path d="M7 14h10v6H7v-6z" />
          <circle cx="16.5" cy="11" r="0.8" fill="currentColor" />
        </svg>
      );
  }
}
