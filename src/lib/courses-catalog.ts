import type { CourseItem, SiteSettings } from "./types";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  portal_name: "BabaAli Graphics Service Classes",
  tagline:
    "Hands-on creative print, branding, packaging & digital production training.",
  phones: ["09121638807", "09131905488"],
  email: "Babaaligraphicsservice@gmail.com",
  whatsapp_number: "2349121638807",
  primary_blue: "#1D4ED8",
  primary_red: "#DC2626",
  logo_url: null,
  privacy_version: "2026.1",
  privacy_policy_text: `BabaAli Graphics Service Classes Privacy & Training Policy [SAMPLE]

1. Student Data Privacy: Your contact details, submitted practical photos, assignments, attendance records, and certificates are visible only to you, authorized trainers for your enrolled classes, and portal administrators.
2. Academic Integrity: All practical work photos and assignments must be your own work.
3. Payments & Receipts: Course fee payments are verified securely via Paystack. Never share your password with anyone.
4. Certificate Verification: Public verification links display only your certificate number, course name, completion date, and recipient status.`,
  faqs: [
    {
      q: "[SAMPLE] How do I enroll in a BabaAli Graphics Service Class?",
      a: "Create a free student account, accept the Privacy & Policies notice, browse the 10 training classes, and enroll in an open section or complete your sample fee payment.",
    },
    {
      q: "[SAMPLE] Can I take more than one class at a time?",
      a: "Yes. You can enroll in multiple classes such as Paper Bags, Graphics Design, and Screen Printing based on section timetables.",
    },
    {
      q: "[SAMPLE] How are certificates issued and verified?",
      a: "Once you complete your practical activities, assessments, and assignments, an administrator issues your PDF or image certificate with a unique number and QR code for instant public verification.",
    },
    {
      q: "[SAMPLE] What devices work best with this portal?",
      a: "The portal is mobile-first and optimized for low-end smartphones and slow networks, with dark mode and downloadable timetables.",
    },
  ],
};

export const TEN_CLASSES_FALLBACK: CourseItem[] = [
  {
    id: "sample-1",
    slug: "paper-bags",
    sort_order: 1,
    title: "Paper Bags",
    icon_key: "paper-bag",
    short_description:
      "[SAMPLE] Learn custom paper bag die-lines, creasing, handle finishing, and brand print production.",
    sample_fee_ngn: 25000,
    is_published: true,
  },
  {
    id: "sample-2",
    slug: "graphics-design",
    sort_order: 2,
    title: "Graphics Design",
    icon_key: "graphics-design",
    short_description:
      "[SAMPLE] Master layout, typography, colour separation, and print-ready artwork preparation.",
    sample_fee_ngn: 30000,
    is_published: true,
  },
  {
    id: "sample-3",
    slug: "keyholders",
    sort_order: 3,
    title: "Keyholders",
    icon_key: "keyholder",
    short_description:
      "[SAMPLE] Practical fabrication, acrylic/metal branding, resin doming, and batch finishing for keyholders.",
    sample_fee_ngn: 18000,
    is_published: true,
  },
  {
    id: "sample-4",
    slug: "frames",
    sort_order: 4,
    title: "Frames",
    icon_key: "frame",
    short_description:
      "[SAMPLE] Precision mitre cutting, glass/acrylic mounting, matting, and display frame assembly.",
    sample_fee_ngn: 22000,
    is_published: true,
  },
  {
    id: "sample-5",
    slug: "custom-boxes",
    sort_order: 5,
    title: "Custom Boxes",
    icon_key: "custom-box",
    short_description:
      "[SAMPLE] Structural packaging, rigid & folding carton templates, lamination, and quality checks.",
    sample_fee_ngn: 35000,
    is_published: true,
  },
  {
    id: "sample-6",
    slug: "medals",
    sort_order: 6,
    title: "Medals",
    icon_key: "medal",
    short_description:
      "[SAMPLE] Award medal casting/sublimation prep, ribbon attachment, and engraving workflows.",
    sample_fee_ngn: 20000,
    is_published: true,
  },
  {
    id: "sample-7",
    slug: "awards",
    sort_order: 7,
    title: "Awards",
    icon_key: "award",
    short_description:
      "[SAMPLE] Crystal, plaque, and acrylic award personalization, alignment, and presentation packaging.",
    sample_fee_ngn: 28000,
    is_published: true,
  },
  {
    id: "sample-8",
    slug: "screen-printing",
    sort_order: 8,
    title: "Screen Printing",
    icon_key: "screen-printing",
    short_description:
      "[SAMPLE] Mesh prep, emulsion exposure, registration, ink curing, and multi-surface screen printing.",
    sample_fee_ngn: 32000,
    is_published: true,
  },
  {
    id: "sample-9",
    slug: "jotters",
    sort_order: 9,
    title: "Jotters",
    icon_key: "jotter",
    short_description:
      "[SAMPLE] Cover design, paper collation, spiral/perfect binding, trimming, and branded jotter production.",
    sample_fee_ngn: 24000,
    is_published: true,
  },
  {
    id: "sample-10",
    slug: "typing-and-printing",
    sort_order: 10,
    title: "Typing and Printing",
    icon_key: "typing-printing",
    short_description:
      "[SAMPLE] Fast document typesetting, formatting, imposition, and high-volume print operations.",
    sample_fee_ngn: 15000,
    is_published: true,
  },
];

export function formatPhoneToWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}
