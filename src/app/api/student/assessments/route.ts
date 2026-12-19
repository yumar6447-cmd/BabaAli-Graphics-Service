import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import type { AssessmentQuestion } from "@/lib/types";

export async function POST(request: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Service role key not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    assessment_id?: string;
    answers?: Record<string, number>;
  };

  if (!body.assessment_id || !body.answers) {
    return NextResponse.json(
      { error: "assessment_id and answers are required." },
      { status: 400 }
    );
  }

  const { data: assessment, error: fetchError } = await admin
    .from("assessments")
    .select("*")
    .eq("id", body.assessment_id)
    .eq("is_published", true)
    .single();

  if (fetchError || !assessment) {
    return NextResponse.json(
      { error: "Assessment not found or hidden." },
      { status: 404 }
    );
  }

  // Prevent retakes once submitted
  const { data: existingAttempt } = await admin
    .from("assessment_attempts")
    .select("id")
    .eq("assessment_id", assessment.id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (existingAttempt) {
    return NextResponse.json(
      { error: "You have already submitted this assessment." },
      { status: 409 }
    );
  }

  const questions = Array.isArray(assessment.questions)
    ? (assessment.questions as AssessmentQuestion[])
    : [];

  let earned = 0;
  let totalPoints = 0;

  for (const q of questions) {
    const pts = Number(q.points ?? 1);
    totalPoints += pts;
    const chosen = body.answers[q.id];
    if (
      typeof chosen === "number" &&
      typeof q.correct_index === "number" &&
      chosen === q.correct_index
    ) {
      earned += pts;
    }
  }

  const maxScore = totalPoints > 0 ? assessment.max_marks : assessment.max_marks;
  const scaledScore =
    totalPoints > 0
      ? Math.round(((earned / totalPoints) * assessment.max_marks) * 100) / 100
      : 0;

  const { data: attempt, error: insertError } = await admin
    .from("assessment_attempts")
    .insert({
      assessment_id: assessment.id,
      student_id: ctx.userId,
      answers: body.answers,
      score: scaledScore,
      max_score: maxScore,
      feedback:
        questions.length > 0
          ? `Auto-graded (${earned}/${totalPoints} points).`
          : "Submitted for trainer review.",
      status: questions.length > 0 ? "graded" : "submitted",
      submitted_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 400 });
  }

  return NextResponse.json({ attempt });
}
