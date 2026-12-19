"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, Download, ExternalLink } from "lucide-react";

export interface StudentCertificateRow {
  id: string;
  certificate_number: string;
  course_title: string;
  file_url: string;
  file_type: "pdf" | "image";
  file_name: string;
  issued_at: string;
  notes: string;
  is_revoked: boolean;
  qr_data_url: string;
}

export function StudentCertificatesClient({
  certificates,
}: {
  certificates: StudentCertificateRow[];
}) {
  const [err, setErr] = useState<string | null>(null);

  async function downloadCertificate(path: string) {
    setErr(null);
    const res = await fetch(
      `/api/files/signed-url?bucket=certificates&path=${encodeURIComponent(path)}`
    );
    const data = await res.json().catch(() => ({}));
    if (data.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } else {
      setErr(data.error ?? "Could not fetch certificate file.");
    }
  }

  return (
    <div className="space-y-4">
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-[#B91C1C]">
          {err}
        </div>
      )}

      {certificates.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center">
          <Award className="mx-auto h-10 w-10 text-[#1D4ED8]" />
          <h2 className="mt-3 text-lg font-extrabold text-[#0F2D6B] dark:text-white">
            No Certificates Issued Yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Once you complete your class work, the Administrator will upload
            your verifiable PDF or image certificate here.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {certificates.map((cert) => (
            <div
              key={cert.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      cert.is_revoked
                        ? "bg-red-100 text-[#DC2626]"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {cert.is_revoked ? "Revoked" : "Verified Certificate"}
                  </span>
                  <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                    {cert.course_title}
                  </h2>
                  <p className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-blue-300">
                    {cert.certificate_number}
                  </p>
                  <p className="text-xs text-slate-500">
                    Issued: {new Date(cert.issued_at).toLocaleDateString()} ·{" "}
                    {cert.file_type.toUpperCase()}
                  </p>
                  {cert.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {cert.notes}
                    </p>
                  )}
                </div>

                {cert.qr_data_url && (
                  <div className="shrink-0 rounded-xl border border-[var(--border)] bg-white p-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cert.qr_data_url}
                      alt={`QR verification for ${cert.certificate_number}`}
                      className="h-20 w-20"
                    />
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => downloadCertificate(cert.file_url)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-xs font-bold text-white hover:bg-[#B91C1C]"
                >
                  <Download className="h-4 w-4" />
                  <span>View / Download {cert.file_type.toUpperCase()}</span>
                </button>
                <Link
                  href={`/verify/${cert.certificate_number}`}
                  target="_blank"
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#1D4ED8] px-4 text-xs font-bold text-[#1D4ED8] hover:bg-blue-50"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Public Verify Link</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
