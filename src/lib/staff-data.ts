import "server-only";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import type { StaffSubmissionRow } from "@/components/StaffClassworkClient";
import type {
  ActivityItem,
  AssessmentItem,
  AssignmentItem,
  CourseItem,
  SectionItem,
} from "@/lib/types";

export async function loadStaffClassworkData(
  userId: string,
  role: "admin" | "trainer"
) {
  const admin = await createPrivilegedSupabaseClient();
  if (!admin) {
    return {
      courses: [] as CourseItem[],
      sections: [] as SectionItem[],
      activities: [] as ActivityItem[],
      assessments: [] as AssessmentItem[],
      assignments: [] as AssignmentItem[],
      submissions: [] as StaffSubmissionRow[],
    };
  }

  let allowedCourseIds: string[] | null = null;
  if (role === "trainer") {
    const { data: tc } = await admin
      .from("trainer_courses")
      .select("course_id")
      .eq("trainer_id", userId);
    allowedCourseIds = (tc ?? []).map((r) => r.course_id);
  }

  const coursesQuery = admin
    .from("courses")
    .select("*")
    .order("sort_order", { ascending: true });
  if (allowedCourseIds !== null) {
    if (allowedCourseIds.length === 0) {
      return {
        courses: [],
        sections: [],
        activities: [],
        assessments: [],
        assignments: [],
        submissions: [],
      };
    }
    coursesQuery.in("id", allowedCourseIds);
  }

  const { data: coursesData } = await coursesQuery;
  const courses = (coursesData ?? []) as CourseItem[];
  const courseIds = courses.map((c) => c.id);

  if (courseIds.length === 0) {
    return {
      courses,
      sections: [],
      activities: [],
      assessments: [],
      assignments: [],
      submissions: [],
    };
  }

  const [secRes, actRes, asmRes, asgRes, profilesRes] = await Promise.all([
    admin.from("sections").select("*").in("course_id", courseIds),
    admin
      .from("activities")
      .select("*")
      .in("course_id", courseIds)
      .order("created_at", { ascending: false }),
    admin
      .from("assessments")
      .select("*")
      .in("course_id", courseIds)
      .order("created_at", { ascending: false }),
    admin
      .from("assignments")
      .select("*")
      .in("course_id", courseIds)
      .order("created_at", { ascending: false }),
    admin.from("profiles").select("id, full_name, email"),
  ]);

  const sections = (secRes.data ?? []) as SectionItem[];
  const activities = (actRes.data ?? []) as ActivityItem[];
  const assessments = (asmRes.data ?? []) as AssessmentItem[];
  const assignments = (asgRes.data ?? []) as AssignmentItem[];
  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p])
  );
  const courseMap = new Map(courses.map((c) => [c.id, c.title]));

  const actIds = activities.map((a) => a.id);
  const asgIds = assignments.map((a) => a.id);
  const asmIds = assessments.map((a) => a.id);

  const [actSubs, asgSubs, asmAtts] = await Promise.all([
    actIds.length > 0
      ? admin
          .from("activity_submissions")
          .select("*")
          .in("activity_id", actIds)
          .order("submitted_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    asgIds.length > 0
      ? admin
          .from("assignment_submissions")
          .select("*")
          .in("assignment_id", asgIds)
          .order("submitted_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    asmIds.length > 0
      ? admin
          .from("assessment_attempts")
          .select("*")
          .in("assessment_id", asmIds)
          .order("submitted_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const submissions: StaffSubmissionRow[] = [];

  for (const s of actSubs.data ?? []) {
    const parent = activities.find((a) => a.id === s.activity_id);
    const stu = profileMap.get(s.student_id);
    submissions.push({
      id: s.id,
      kind: "activity_submission",
      item_title: parent?.title ?? "Activity",
      course_title: courseMap.get(parent?.course_id ?? "") ?? "",
      student_name: stu?.full_name || "Student",
      student_email: stu?.email || "",
      file_path: s.photo_url,
      file_name: "Practical Photo",
      notes: s.notes,
      marks: s.marks,
      max_marks: parent?.max_marks ?? 100,
      feedback: s.feedback ?? "",
      status: s.status,
      submitted_at: s.submitted_at,
    });
  }

  for (const s of asgSubs.data ?? []) {
    const parent = assignments.find((a) => a.id === s.assignment_id);
    const stu = profileMap.get(s.student_id);
    submissions.push({
      id: s.id,
      kind: "assignment_submission",
      item_title: parent?.title ?? "Assignment",
      course_title: courseMap.get(parent?.course_id ?? "") ?? "",
      student_name: stu?.full_name || "Student",
      student_email: stu?.email || "",
      file_path: s.file_url,
      file_name: s.file_name,
      notes: s.notes,
      marks: s.marks,
      max_marks: parent?.max_marks ?? 100,
      feedback: s.feedback ?? "",
      status: s.status,
      submitted_at: s.submitted_at,
    });
  }

  for (const s of asmAtts.data ?? []) {
    const parent = assessments.find((a) => a.id === s.assessment_id);
    const stu = profileMap.get(s.student_id);
    submissions.push({
      id: s.id,
      kind: "assessment_attempt",
      item_title: parent?.title ?? "Assessment",
      course_title: courseMap.get(parent?.course_id ?? "") ?? "",
      student_name: stu?.full_name || "Student",
      student_email: stu?.email || "",
      marks: s.score,
      max_marks: parent?.max_marks ?? 100,
      feedback: s.feedback ?? "",
      status: s.status,
      submitted_at: s.submitted_at,
    });
  }

  return { courses, sections, activities, assessments, assignments, submissions };
}
