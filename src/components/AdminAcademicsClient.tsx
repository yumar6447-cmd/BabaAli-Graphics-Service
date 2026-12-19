"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Megaphone,
  UserCheck,
} from "lucide-react";
import { ConfirmButton } from "./ConfirmButton";
import type {
  AnnouncementItem,
  CourseItem,
  EventItem,
  LessonItem,
  Profile,
  SectionItem,
} from "@/lib/types";

interface AdminAcademicsClientProps {
  isAdmin: boolean;
  courses: CourseItem[];
  sections: SectionItem[];
  lessons: LessonItem[];
  announcements: AnnouncementItem[];
  events: EventItem[];
  students: Profile[];
}

export function AdminAcademicsClient({
  isAdmin,
  courses,
  sections,
  lessons,
  announcements,
  events,
  students,
}: AdminAcademicsClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "courses" | "lessons" | "sections" | "events" | "announcements" | "attendance"
  >(isAdmin ? "courses" : "lessons");

  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Course creation state
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cFee, setCFee] = useState(25000);
  const [cIcon, setCIcon] = useState("graphics-design");

  // Lesson creation state
  const [lTitle, setLTitle] = useState("");
  const [lContent, setLContent] = useState("");
  const [lVideo, setLVideo] = useState("");
  const [lFileUrl, setLFileUrl] = useState<string | null>(null);
  const [lFileName, setLFileName] = useState<string | null>(null);

  // Section creation state
  const [sName, setSName] = useState("");
  const [sSchedule, setSSchedule] = useState("");
  const [sRoom, setSRoom] = useState("Studio Workshop [SAMPLE]");

  // Event creation state
  const [eTitle, setETitle] = useState("");
  const [eType, setEType] = useState("class");
  const [eStart, setEStart] = useState("");
  const [eLocation, setELocation] = useState("BabaAli Training Studio [SAMPLE]");

  // Announcement state
  const [aTitle, setATitle] = useState("");
  const [aBody, setABody] = useState("");
  const [aCourse, setACourse] = useState("");

  // Attendance & Enrollment state
  const [attStudent, setAttStudent] = useState(students[0]?.id ?? "");
  const [attDate, setAttDate] = useState("2026-12-18");
  const [attStatus, setAttStatus] = useState("present");

  async function postEntity(payload: Record<string, unknown>, successText: string) {
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/admin/academics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Action failed.");
      return false;
    }
    setMsg(successText);
    router.refresh();
    return true;
  }

  async function patchEntity(payload: Record<string, unknown>) {
    await fetch("/api/admin/academics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    router.refresh();
  }

  async function deleteEntity(entity: string, id: string) {
    await fetch(
      `/api/admin/academics?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    setMsg("Deleted successfully.");
    router.refresh();
  }

  async function uploadLessonAttachment(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("bucket", "course-materials");
    fd.append("folder", courseId || "general");
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setLFileUrl(data.path);
      setLFileName(data.fileName);
    } else {
      setErr(data.error ?? "Upload failed.");
    }
  }

  const courseName = (id: string | null) =>
    id ? courses.find((c) => c.id === id)?.title ?? "Course" : "All Classes";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          ...(isAdmin
            ? [{ key: "courses", label: "Courses & Fees", icon: BookOpen }]
            : []),
          { key: "lessons", label: "Lessons", icon: BookOpen },
          { key: "sections", label: "Sections", icon: Layers },
          { key: "events", label: "Calendar Events", icon: Calendar },
          { key: "announcements", label: "Announcements", icon: Megaphone },
          { key: "attendance", label: "Attendance & Enroll", icon: UserCheck },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold ${
                tab === item.key
                  ? "bg-[#DC2626] text-white"
                  : "border border-[var(--border)] bg-[var(--card)] text-[#0F2D6B] dark:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-[#B91C1C]">
          {err}
        </div>
      )}

      {tab === "courses" && isAdmin && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await postEntity(
                {
                  entity: "course",
                  title: cTitle,
                  short_description: cDesc,
                  sample_fee_ngn: cFee,
                  icon_key: cIcon,
                },
                "Course added."
              );
              if (ok) {
                setCTitle("");
                setCDesc("");
              }
            }}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 lg:col-span-5"
          >
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Add New Class / Course
            </h2>
            <input
              required
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              placeholder="Class Title"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <textarea
              rows={3}
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              placeholder="Short description..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="number"
                min={0}
                value={cFee}
                onChange={(e) => setCFee(Number(e.target.value))}
                placeholder="Fee (NGN)"
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
              />
              <select
                value={cIcon}
                onChange={(e) => setCIcon(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
              >
                <option value="paper-bag">Paper Bag Icon</option>
                <option value="graphics-design">Graphics Design Icon</option>
                <option value="keyholder">Keyholder Icon</option>
                <option value="frame">Frame Icon</option>
                <option value="custom-box">Custom Box Icon</option>
                <option value="medal">Medal Icon</option>
                <option value="award">Award Icon</option>
                <option value="screen-printing">Screen Printing Icon</option>
                <option value="jotter">Jotter Icon</option>
                <option value="typing-printing">Typing &amp; Printing Icon</option>
              </select>
            </div>
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white hover:bg-[#B91C1C]"
            >
              Add Course
            </button>
          </form>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Courses &amp; Fees ({courses.length})
            </h2>
            {courses.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <div>
                  <p className="font-bold text-[#0F2D6B] dark:text-white">
                    {c.sort_order}. {c.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Fee: ₦{c.sample_fee_ngn.toLocaleString("en-NG")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const nextFee = window.prompt(
                        `Update sample fee (NGN) for ${c.title}:`,
                        String(c.sample_fee_ngn)
                      );
                      if (nextFee !== null && !Number.isNaN(Number(nextFee))) {
                        patchEntity({
                          entity: "course",
                          id: c.id,
                          sample_fee_ngn: Number(nextFee),
                        });
                      }
                    }}
                    className="rounded-lg border border-[#1D4ED8] px-2.5 py-1.5 text-xs font-bold text-[#1D4ED8]"
                  >
                    Edit Fee
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      patchEntity({
                        entity: "course",
                        id: c.id,
                        is_published: !c.is_published,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-bold"
                  >
                    {c.is_published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>
                  <ConfirmButton
                    onConfirm={() => deleteEntity("course", c.id)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "lessons" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await postEntity(
                {
                  entity: "lesson",
                  course_id: courseId,
                  title: lTitle,
                  content_markdown: lContent,
                  video_url: lVideo || null,
                  attachment_url: lFileUrl,
                  attachment_name: lFileName,
                },
                "Lesson added."
              );
              if (ok) {
                setLTitle("");
                setLContent("");
                setLVideo("");
                setLFileUrl(null);
                setLFileName(null);
              }
            }}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 lg:col-span-5"
          >
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Add Course Lesson
            </h2>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <input
              required
              value={lTitle}
              onChange={(e) => setLTitle(e.target.value)}
              placeholder="Lesson Title"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <textarea
              rows={4}
              value={lContent}
              onChange={(e) => setLContent(e.target.value)}
              placeholder="Lesson notes & key takeaways..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm"
            />
            <input
              type="url"
              value={lVideo}
              onChange={(e) => setLVideo(e.target.value)}
              placeholder="Video URL (YouTube / Vimeo link, optional)"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <input
              type="file"
              onChange={uploadLessonAttachment}
              className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#1D4ED8]"
            />
            {lFileName && (
              <p className="text-xs font-semibold text-emerald-700">
                Attached: {lFileName}
              </p>
            )}
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white"
            >
              Publish Lesson
            </button>
          </form>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Lessons ({lessons.length})
            </h2>
            {lessons.map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <div>
                  <p className="text-xs font-bold text-[#1D4ED8]">
                    {courseName(l.course_id)}
                  </p>
                  <p className="font-bold text-[#0F2D6B] dark:text-white">
                    {l.title}
                  </p>
                </div>
                <ConfirmButton onConfirm={() => deleteEntity("lesson", l.id)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "sections" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await postEntity(
                {
                  entity: "section",
                  course_id: courseId,
                  name: sName,
                  schedule_text: sSchedule,
                  room_or_mode: sRoom,
                },
                "Section batch created."
              );
              if (ok) {
                setSName("");
                setSSchedule("");
              }
            }}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 lg:col-span-5"
          >
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Add Class Section / Batch
            </h2>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <input
              required
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              placeholder="e.g. [SAMPLE] Batch C · Weekend"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <input
              required
              value={sSchedule}
              onChange={(e) => setSSchedule(e.target.value)}
              placeholder="e.g. Sat · 10:00 AM – 2:00 PM"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <input
              value={sRoom}
              onChange={(e) => setSRoom(e.target.value)}
              placeholder="Studio room or online"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white"
            >
              Save Section
            </button>
          </form>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Sections ({sections.length})
            </h2>
            {sections.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <div>
                  <p className="text-xs font-bold text-[#1D4ED8]">
                    {courseName(s.course_id)}
                  </p>
                  <p className="font-bold text-[#0F2D6B] dark:text-white">
                    {s.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {s.schedule_text} · {s.room_or_mode}
                  </p>
                </div>
                <ConfirmButton onConfirm={() => deleteEntity("section", s.id)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "events" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await postEntity(
                {
                  entity: "event",
                  course_id: isAdmin ? null : courseId,
                  title: eTitle,
                  event_type: eType,
                  starts_at: new Date(eStart).toISOString(),
                  location: eLocation,
                },
                "Event added to Calendar."
              );
              if (ok) setETitle("");
            }}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 lg:col-span-5"
          >
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Add Calendar Event
            </h2>
            <input
              required
              value={eTitle}
              onChange={(e) => setETitle(e.target.value)}
              placeholder="Event Title"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <select
              value={eType}
              onChange={(e) => setEType(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            >
              <option value="class">Class Session</option>
              <option value="workshop">Workshop</option>
              <option value="exam">Exam / Test</option>
              <option value="deadline">Deadline</option>
              <option value="general">General</option>
            </select>
            <input
              type="datetime-local"
              required
              value={eStart}
              onChange={(e) => setEStart(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <input
              value={eLocation}
              onChange={(e) => setELocation(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white"
            >
              Publish Event
            </button>
          </form>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Calendar Events ({events.length})
            </h2>
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase text-[#DC2626]">
                    {ev.event_type}
                  </span>
                  <p className="font-bold text-[#0F2D6B] dark:text-white">
                    {ev.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(ev.starts_at).toLocaleString()} · {ev.location}
                  </p>
                </div>
                <ConfirmButton onConfirm={() => deleteEntity("event", ev.id)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "announcements" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await postEntity(
                {
                  entity: "announcement",
                  course_id: aCourse || null,
                  title: aTitle,
                  body: aBody,
                  is_pinned: true,
                },
                "Announcement posted."
              );
              if (ok) {
                setATitle("");
                setABody("");
              }
            }}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 lg:col-span-5"
          >
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Post Announcement
            </h2>
            <select
              value={aCourse}
              onChange={(e) => setACourse(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            >
              {isAdmin && <option value="">Portal-wide Announcement</option>}
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <input
              required
              value={aTitle}
              onChange={(e) => setATitle(e.target.value)}
              placeholder="Headline"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <textarea
              required
              rows={4}
              value={aBody}
              onChange={(e) => setABody(e.target.value)}
              placeholder="Announcement details..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm"
            />
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white"
            >
              Publish Announcement
            </button>
          </form>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Announcements ({announcements.length})
            </h2>
            {announcements.map((an) => (
              <div
                key={an.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase text-[#1D4ED8]">
                    {courseName(an.course_id)}
                  </span>
                  <p className="font-bold text-[#0F2D6B] dark:text-white">
                    {an.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {an.body}
                  </p>
                </div>
                <ConfirmButton
                  onConfirm={() => deleteEntity("announcement", an.id)}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "attendance" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postEntity(
                {
                  entity: "attendance",
                  course_id: courseId,
                  student_id: attStudent,
                  session_date: attDate,
                  status: attStatus,
                },
                "Attendance saved."
              );
            }}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
              Mark Student Attendance
            </h2>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              value={attStudent}
              onChange={(e) => setAttStudent(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name || s.email} ({s.student_code ?? "Student"})
                </option>
              ))}
            </select>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
              />
              <select
                value={attStatus}
                onChange={(e) => setAttStatus(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
              >
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
                <option value="excused">Excused</option>
              </select>
            </div>
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#1D4ED8] px-5 text-sm font-bold text-white"
            >
              Save Attendance Record
            </button>
          </form>

          {isAdmin && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postEntity(
                  {
                    entity: "enrollment",
                    course_id: courseId,
                    student_id: attStudent,
                  },
                  "Student enrolled in course."
                );
              }}
              className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4"
            >
              <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                Enroll Student into Course
              </h2>
              <select
                value={attStudent}
                onChange={(e) => setAttStudent(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name || s.email} ({s.student_code ?? "Student"})
                  </option>
                ))}
              </select>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm font-semibold"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-11 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white"
              >
                Enroll Student
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
