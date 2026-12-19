"use client";

import { jsPDF } from "jspdf";
import { Download, Layers } from "lucide-react";

interface SectionRow {
  id: string;
  course_title: string;
  name: string;
  schedule_text: string;
  room_or_mode: string;
  start_date: string | null;
  end_date: string | null;
  capacity: number;
  enrolled: boolean;
}

export function SectionsTimetableClient({
  sections,
  portalName,
  studentName,
}: {
  sections: SectionRow[];
  portalName: string;
  studentName: string;
}) {
  function downloadTimetablePdf() {
    const doc = new jsPDF();
    doc.setFillColor(15, 45, 107);
    doc.rect(0, 0, 210, 28, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text(portalName, 14, 14);
    doc.setFontSize(10);
    doc.text(`Class Timetable · Student: ${studentName}`, 14, 22);

    doc.setTextColor(15, 23, 42);
    let y = 40;
    for (const s of sections) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(11);
      doc.text(`${s.course_title} — ${s.name}`, 14, y);
      doc.setFontSize(9);
      doc.text(
        `Schedule: ${s.schedule_text} | Venue: ${s.room_or_mode}${
          s.enrolled ? " [ENROLLED]" : ""
        }`,
        14,
        y + 5
      );
      y += 14;
    }

    doc.save("babaali-class-timetable.pdf");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Download your complete class timetable for offline viewing.
        </p>
        <button
          type="button"
          onClick={downloadTimetablePdf}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-bold text-white hover:bg-[#B91C1C]"
        >
          <Download className="h-4 w-4" />
          <span>Download Timetable (PDF)</span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <div
            key={s.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#1D4ED8] dark:bg-blue-950 dark:text-blue-300">
                <Layers className="h-3.5 w-3.5" />
                <span>{s.course_title}</span>
              </span>
              {s.enrolled && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  My Batch
                </span>
              )}
            </div>
            <h2 className="text-base font-extrabold text-[#0F2D6B] dark:text-white">
              {s.name}
            </h2>
            <p className="text-sm font-semibold text-[#DC2626]">
              {s.schedule_text}
            </p>
            <p className="text-xs text-slate-500">
              Location: {s.room_or_mode} · Capacity: {s.capacity}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
