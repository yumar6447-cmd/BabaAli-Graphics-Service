export type UploadBucket =
  | "avatars"
  | "site-assets"
  | "course-materials"
  | "submissions"
  | "certificates";

export interface UploadRule {
  maxBytes: number;
  allowedTypes: string[];
  publicBucket: boolean;
}

export const UPLOAD_RULES: Record<UploadBucket, UploadRule> = {
  avatars: {
    maxBytes: 2 * 1024 * 1024, // 2 MB
    allowedTypes: ["image/jpeg", "image/png", "image/webp"],
    publicBucket: true,
  },
  "site-assets": {
    maxBytes: 3 * 1024 * 1024, // 3 MB
    allowedTypes: ["image/jpeg", "image/png", "image/webp"],
    publicBucket: true,
  },
  "course-materials": {
    maxBytes: 10 * 1024 * 1024, // 10 MB
    allowedTypes: [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/zip",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    publicBucket: false,
  },
  submissions: {
    maxBytes: 10 * 1024 * 1024, // 10 MB
    allowedTypes: [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/zip",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    publicBucket: false,
  },
  certificates: {
    maxBytes: 10 * 1024 * 1024, // 10 MB
    allowedTypes: [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ],
    publicBucket: false,
  },
};

export function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned.slice(-80) || "file";
}

export function validateUploadFile(
  bucket: UploadBucket,
  file: { type: string; size: number },
  photoOnly = false
): string | null {
  const rule = UPLOAD_RULES[bucket];
  if (!rule) return "Unsupported upload bucket.";

  const allowed = photoOnly
    ? ["image/jpeg", "image/png", "image/webp"]
    : rule.allowedTypes;

  if (!allowed.includes(file.type)) {
    return `File type "${file.type || "unknown"}" is not allowed here.`;
  }
  const maxBytes = photoOnly ? Math.min(rule.maxBytes, 5 * 1024 * 1024) : rule.maxBytes;
  if (file.size <= 0 || file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `File size must be between 1 byte and ${mb} MB.`;
  }
  return null;
}
