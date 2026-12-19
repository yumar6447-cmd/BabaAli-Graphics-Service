"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  Camera,
  CheckCircle2,
  MessageSquare,
  Paperclip,
  PlayCircle,
  UserCheck,
} from "lucide-react";
import type {
  ActivityItem,
  ActivitySubmissionItem,
  AttendanceItem,
  CourseItem,
  EngagePostItem,
  LessonItem,
} from "@/lib/types";

interface ReplyItem {
  id: string;
  post_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

interface CourseWorkspaceClientProps {
  course: CourseItem;
  lessons: LessonItem[];
  posts: (EngagePostItem & { author_name: string; author_role: string })[];
  replies: ReplyItem[];
  activities: ActivityItem[];
  activitySubmissions: ActivitySubmissionItem[];
  attendance: AttendanceItem[];
  gradesSummary: { label: string; score: string; status: string }[];
}

export function CourseWorkspaceClient({
  course,
  lessons,
  posts,
  replies,
  activities,
  activitySubmissions,
  attendance,
  gradesSummary,
}: CourseWorkspaceClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "engage" | "activities" | "lessons" | "grades"
  >("lessons");

  const [postType, setPostType] = useState<"discussion" | "question">(
    "discussion"
  );
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submitPost(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/student/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "engage_post",
        course_id: course.id,
        post_type: postType,
        title: postTitle,
        body: postBody,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Could not post.");
      return;
    }
    setPostTitle("");
    setPostBody("");
    setMsg("Posted to Engage!");
    router.refresh();
  }

  async function submitReply(postId: string) {
    const body = replyDrafts[postId]?.trim();
    if (!body) return;
    const res = await fetch("/api/student/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "engage_reply", post_id: postId, body }),
    });
    if (res.ok) {
      setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
      router.refresh();
    }
  }

  async function openLessonFile(path: string) {
    const res = await fetch(
      `/api/files/signed-url?bucket=course-materials&path=${encodeURIComponent(path)}`
    );
    const data = await res.json().catch(() => ({}));
    if (data.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { key: "lessons", label: `Lessons (${lessons.length})`, icon: BookOpen },
          { key: "engage", label: `Engage (${posts.length})`, icon: MessageSquare },
          { key: "activities", label: `Activities (${activities.length})`, icon: Camera },
          { key: "grades", label: "Grades & Attendance", icon: UserCheck },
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
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-[#B91C1C]">
          {err}
        </div>
      )}

      {tab === "lessons" && (
        <div className="space-y-4">
          {lessons.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-sm text-slate-500">
              No lessons published for this class yet.
            </div>
          ) : (
            lessons.map((lesson, idx) => (
              <article
                key={lesson.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-3"
              >
                <span className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Lesson {idx + 1}
                </span>
                <h2 className="text-lg font-extrabold text-[#0F2D6B] dark:text-white">
                  {lesson.title}
                </h2>
                <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {lesson.content_markdown}
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  {lesson.video_url && (
                    <a
                      href={lesson.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-xs font-bold text-white"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>Watch Lesson Video</span>
                    </a>
                  )}
                  {lesson.attachment_url && (
                    <button
                      type="button"
                      onClick={() => openLessonFile(lesson.attachment_url!)}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#1D4ED8] px-4 text-xs font-bold text-[#1D4ED8]"
                    >
                      <Paperclip className="h-4 w-4" />
                      <span>
                        Download {lesson.attachment_name ?? "Resource"}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === "engage" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={submitPost}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3 lg:col-span-5"
          >
            <h2 className="text-base font-extrabold text-[#0F2D6B] dark:text-white">
              Start a Discussion or Ask a Question
            </h2>
            <select
              value={postType}
              onChange={(e) =>
                setPostType(e.target.value as "discussion" | "question")
              }
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-xs font-bold uppercase"
            >
              <option value="discussion">Discussion</option>
              <option value="question">Question</option>
            </select>
            <input
              required
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Topic title"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
            <textarea
              required
              rows={3}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="Write your question or thought..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm"
            />
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#DC2626] px-5 text-sm font-bold text-white"
            >
              Post to Engage
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {posts.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-sm text-slate-500">
                No discussions yet. Start the conversation!
              </div>
            ) : (
              posts.map((post) => {
                const postReplies = replies.filter(
                  (r) => r.post_id === post.id
                );
                return (
                  <div
                    key={post.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1D4ED8]">
                        {post.post_type}
                      </span>
                      <span className="text-xs text-slate-500">
                        {post.author_name} ({post.author_role}) ·{" "}
                        {new Date(post.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-[#0F2D6B] dark:text-white">
                      {post.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {post.body}
                    </p>

                    {postReplies.length > 0 && (
                      <div className="space-y-2 border-l-2 border-[#1D4ED8] pl-3">
                        {postReplies.map((r) => (
                          <div key={r.id} className="text-xs">
                            <span className="font-bold text-[#0F2D6B] dark:text-white">
                              {r.author_name}:{" "}
                            </span>
                            <span className="text-slate-600 dark:text-slate-300">
                              {r.body}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <input
                        value={replyDrafts[post.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Write a reply..."
                        className="h-9 flex-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => submitReply(post.id)}
                        className="h-9 rounded-lg bg-[#1D4ED8] px-3 text-xs font-bold text-white"
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === "activities" && (
        <div className="space-y-3">
          {activities.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-sm text-slate-500">
              No activities published for this class yet.
            </div>
          ) : (
            activities.map((act) => {
              const sub = activitySubmissions.find(
                (s) => s.activity_id === act.id
              );
              return (
                <div
                  key={act.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"
                >
                  <div>
                    <h3 className="font-extrabold text-[#0F2D6B] dark:text-white">
                      {act.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {act.instructions}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      Status: {sub ? `${sub.status} (${sub.marks ?? "pending"}/${act.max_marks})` : "Not submitted"}
                    </p>
                  </div>
                  <Link
                    href="/portal/activities"
                    className="inline-flex h-10 items-center rounded-xl bg-[#DC2626] px-4 text-xs font-bold text-white"
                  >
                    Upload Photo / View →
                  </Link>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "grades" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#0F2D6B] dark:text-white">
              My Grades in {course.title}
            </h2>
            {gradesSummary.length === 0 ? (
              <p className="text-sm text-slate-500">No graded items yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)] text-sm">
                {gradesSummary.map((g, i) => (
                  <li key={i} className="flex justify-between py-2">
                    <span className="font-medium">{g.label}</span>
                    <span className="font-bold text-[#1D4ED8]">{g.score}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#0F2D6B] dark:text-white">
              My Attendance ({attendance.length} sessions)
            </h2>
            {attendance.length === 0 ? (
              <p className="text-sm text-slate-500">
                No attendance marked yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)] text-sm">
                {attendance.map((a) => (
                  <li key={a.id} className="flex justify-between py-2">
                    <span className="font-mono text-xs">{a.session_date}</span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold uppercase text-[#1D4ED8]">
                      {a.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
