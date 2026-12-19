import { NextResponse, type NextRequest } from "next/server";
import {
  isLocalDevSandboxEnabled,
  readLocalSandboxFile,
  verifyToken,
} from "@/lib/local-dev-db";

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".zip": "application/zip",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function GET(request: NextRequest) {
  if (!isLocalDevSandboxEnabled()) {
    return NextResponse.json({ error: "Not available" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket") ?? "";
  const relPath = searchParams.get("path") ?? "";
  const token = searchParams.get("token") ?? "";

  const verified = verifyToken(token);
  if (!verified || verified.bucket !== bucket || verified.path !== relPath) {
    return NextResponse.json({ error: "Invalid or expired file token." }, { status: 403 });
  }

  const bytes = readLocalSandboxFile(bucket, relPath);
  if (!bytes) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const extMatch = relPath.toLowerCase().match(/\.[a-z0-9]+$/);
  const contentType =
    (extMatch && MIME_BY_EXT[extMatch[0]]) || "application/octet-stream";

  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, max-age=300",
    },
  });
}
