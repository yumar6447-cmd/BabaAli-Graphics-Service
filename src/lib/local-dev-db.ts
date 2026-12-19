import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import {
  DEFAULT_SITE_SETTINGS,
  TEN_CLASSES_FALLBACK,
} from "@/lib/courses-catalog";
import { getPublicEnv } from "@/lib/env";

export const LOCAL_SESSION_COOKIE = "bgsc_local_session";

const SANDBOX_DIR = path.resolve(process.cwd(), ".local-sandbox");
const DB_FILE = path.join(SANDBOX_DIR, "db.json");
const FILES_DIR = path.join(SANDBOX_DIR, "files");
const SECRET_FILE = path.join(SANDBOX_DIR, ".hmac-secret");

export function isLocalDevSandboxEnabled(): boolean {
  const { isSupabaseConfigured } = getPublicEnv();
  return !isSupabaseConfigured && process.env.NODE_ENV !== "production";
}

function ensureSandboxDirs() {
  fs.mkdirSync(SANDBOX_DIR, { recursive: true });
  fs.mkdirSync(FILES_DIR, { recursive: true });
}

function getHmacSecret(): string {
  ensureSandboxDirs();
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, "utf8").trim();
  }
  const secret = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_FILE, secret, "utf8");
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signToken(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getHmacSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getHmacSecret())
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Record<string, unknown>;
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface LocalAuthUser {
  id: string;
  email: string;
  password_hash: string;
}

type Row = Record<string, unknown>;

interface LocalDbSchema {
  auth_users: LocalAuthUser[];
  profiles: Row[];
  courses: Row[];
  trainer_courses: Row[];
  login_activity: Row[];
  site_settings: Row[];
  cms_pages: Row[];
  admin_activity_log: Row[];
  sections: Row[];
  enrollments: Row[];
  lessons: Row[];
  engage_posts: Row[];
  engage_replies: Row[];
  attendance_records: Row[];
  activities: Row[];
  activity_submissions: Row[];
  assessments: Row[];
  assessment_attempts: Row[];
  assignments: Row[];
  assignment_submissions: Row[];
  events: Row[];
  announcements: Row[];
  notifications: Row[];
  messages: Row[];
  certificates: Row[];
  achievements: Row[];
  payments: Row[];
}

function createInitialDb(): LocalDbSchema {
  const now = new Date().toISOString();
  const samplePasswordHash = hashPassword("BabaAli2026!");

  const adminId = "00000000-0000-4000-8000-000000000001";
  const trainerId = "00000000-0000-4000-8000-000000000002";
  const student1Id = "00000000-0000-4000-8000-000000000003";
  const student2Id = "00000000-0000-4000-8000-000000000004";

  const courses: Row[] = TEN_CLASSES_FALLBACK.map((c) => ({
    ...c,
    id: `10000000-0000-4000-8000-0000000000${String(c.sort_order).padStart(
      2,
      "0"
    )}`,
    created_at: now,
    updated_at: now,
  }));

  const sections: Row[] = courses.map((c, idx) => ({
    id: `20000000-0000-4000-8000-0000000000${String(idx + 1).padStart(
      2,
      "0"
    )}`,
    course_id: c.id,
    name:
      idx < 5
        ? "[SAMPLE] Batch A · Morning"
        : "[SAMPLE] Batch B · Afternoon",
    schedule_text:
      idx < 5
        ? "Mon & Wed · 9:00 AM – 12:00 PM"
        : "Tue & Thu · 1:00 PM – 4:00 PM",
    room_or_mode:
      idx < 5 ? "Main Print Lab [SAMPLE]" : "Design & Finishing Room [SAMPLE]",
    trainer_id: idx < 2 ? trainerId : null,
    start_date: now.slice(0, 10),
    end_date: now.slice(0, 10),
    capacity: 25,
    is_published: true,
    created_at: now,
    updated_at: now,
  }));

  const lessons: Row[] = courses.map((c, idx) => ({
    id: `30000000-0000-4000-8000-0000000000${String(idx + 1).padStart(
      2,
      "0"
    )}`,
    course_id: c.id,
    sort_order: 1,
    title: "[SAMPLE] Tools, Materials & Safety Setup",
    content_markdown: `Welcome to ${String(
      c.title
    )}!\n\n[SAMPLE LESSON NOTES]\n- Inspect studio tools and safety gear before production.\n- Review tolerances, colour registration, and finishing standards.\n- Upload a practical photo under Class Activities to earn feedback.`,
    video_url: null,
    image_url: null,
    attachment_url: null,
    attachment_name: null,
    is_published: true,
    created_by: adminId,
    created_at: now,
    updated_at: now,
  }));

  return {
    auth_users: [
      { id: adminId, email: "admin@babaali.local", password_hash: samplePasswordHash },
      { id: trainerId, email: "trainer@babaali.local", password_hash: samplePasswordHash },
      { id: student1Id, email: "student1@babaali.local", password_hash: samplePasswordHash },
      { id: student2Id, email: "student2@babaali.local", password_hash: samplePasswordHash },
    ],
    profiles: [
      {
        id: adminId,
        email: "admin@babaali.local",
        full_name: "Sample Admin",
        role: "admin",
        student_code: "BGSC-ADMIN-01",
        phone: "09121638807",
        address: "BabaAli Training Studio",
        avatar_url: null,
        theme: "light",
        notification_prefs: { email: true, announcements: true, deadlines: true },
        privacy_accepted_at: now,
        privacy_version: DEFAULT_SITE_SETTINGS.privacy_version,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: trainerId,
        email: "trainer@babaali.local",
        full_name: "Sample Trainer",
        role: "trainer",
        student_code: "BGSC-TRN-01",
        phone: "09131905488",
        address: "BabaAli Print Lab",
        avatar_url: null,
        theme: "light",
        notification_prefs: { email: true, announcements: true, deadlines: true },
        privacy_accepted_at: now,
        privacy_version: DEFAULT_SITE_SETTINGS.privacy_version,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: student1Id,
        email: "student1@babaali.local",
        full_name: "Sample Student 1",
        role: "student",
        student_code: "BGSC-2026-STU001",
        phone: "08000000001",
        address: "",
        avatar_url: null,
        theme: "light",
        notification_prefs: { email: true, announcements: true, deadlines: true },
        privacy_accepted_at: now,
        privacy_version: DEFAULT_SITE_SETTINGS.privacy_version,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: student2Id,
        email: "student2@babaali.local",
        full_name: "Sample Student 2",
        role: "student",
        student_code: "BGSC-2026-STU002",
        phone: "08000000002",
        address: "",
        avatar_url: null,
        theme: "light",
        notification_prefs: { email: true, announcements: true, deadlines: true },
        privacy_accepted_at: now,
        privacy_version: DEFAULT_SITE_SETTINGS.privacy_version,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ],
    courses,
    trainer_courses: [
      { trainer_id: trainerId, course_id: courses[0].id, assigned_by: adminId, created_at: now },
      { trainer_id: trainerId, course_id: courses[1].id, assigned_by: adminId, created_at: now },
    ],
    login_activity: [
      {
        id: crypto.randomUUID(),
        user_id: adminId,
        logged_in_at: now,
        device_label: "Desktop (Windows · Edge)",
        browser: "Edge",
        os: "Windows",
        ip_hint: "127.0.0.1",
      },
    ],
    site_settings: [
      {
        ...DEFAULT_SITE_SETTINGS,
        hero_title: DEFAULT_SITE_SETTINGS.portal_name,
        hero_subtitle: DEFAULT_SITE_SETTINGS.tagline,
        contact_hours: "Monday – Saturday: 9:00 AM – 5:00 PM [SAMPLE]",
        nav_links: [
          { label: "10 Classes", href: "/#classes" },
          { label: "FAQ", href: "/faq" },
          { label: "Contact", href: "/contact" },
          { label: "Privacy", href: "/privacy" },
        ],
        updated_at: now,
      },
    ],
    cms_pages: [],
    admin_activity_log: [],
    sections,
    enrollments: [
      {
        id: crypto.randomUUID(),
        student_id: student1Id,
        course_id: courses[0].id,
        section_id: sections[0].id,
        status: "active",
        progress_percent: 35,
        enrolled_at: now,
      },
      {
        id: crypto.randomUUID(),
        student_id: student2Id,
        course_id: courses[1].id,
        section_id: sections[1].id,
        status: "active",
        progress_percent: 50,
        enrolled_at: now,
      },
    ],
    lessons,
    engage_posts: [],
    engage_replies: [],
    attendance_records: [],
    activities: [
      {
        id: "40000000-0000-4000-8000-000000000001",
        course_id: courses[0].id,
        section_id: sections[0].id,
        title: "[SAMPLE] Paper Bag Creasing & Handle Attachment",
        instructions:
          "Fold a medium craft paper bag, attach twisted handles cleanly, and upload 1 clear photo.",
        attachment_url: null,
        attachment_name: null,
        due_date: new Date(Date.now() + 7 * 86400000).toISOString(),
        max_marks: 100,
        is_published: true,
        created_by: adminId,
        created_at: now,
        updated_at: now,
      },
    ],
    activity_submissions: [],
    assessments: [
      {
        id: "50000000-0000-4000-8000-000000000001",
        course_id: courses[1].id,
        section_id: null,
        title: "[SAMPLE] Graphics Design Print Prep Quiz",
        instructions: "Answer all sample questions carefully.",
        attachment_url: null,
        attachment_name: null,
        due_date: new Date(Date.now() + 7 * 86400000).toISOString(),
        max_marks: 20,
        time_limit_minutes: 15,
        questions: [
          {
            id: "q1",
            prompt: "[SAMPLE] Which colour mode is standard for commercial offset printing?",
            options: ["RGB", "CMYK", "HSB", "HEX"],
            correct_index: 1,
            points: 10,
          },
          {
            id: "q2",
            prompt: "[SAMPLE] What is a standard bleed allowance for print artwork?",
            options: ["0 mm", "3 mm", "30 mm", "100 mm"],
            correct_index: 1,
            points: 10,
          },
        ],
        is_published: true,
        created_by: adminId,
        created_at: now,
        updated_at: now,
      },
    ],
    assessment_attempts: [],
    assignments: [
      {
        id: "60000000-0000-4000-8000-000000000001",
        course_id: courses[0].id,
        section_id: null,
        title: "[SAMPLE] Die-Line Layout Measurement Sheet",
        instructions:
          "Upload your PDF or image die-line measurement layout for a branded gift bag.",
        attachment_url: null,
        attachment_name: null,
        due_date: new Date(Date.now() + 10 * 86400000).toISOString(),
        max_marks: 100,
        is_published: true,
        created_by: adminId,
        created_at: now,
        updated_at: now,
      },
    ],
    assignment_submissions: [],
    events: [
      {
        id: crypto.randomUUID(),
        course_id: null,
        section_id: null,
        title: "[SAMPLE] Student Orientation & Studio Tour",
        description:
          "Introduction to studio safety, materials handling, and portal usage across all 10 BabaAli classes.",
        event_type: "workshop",
        starts_at: new Date(Date.now() + 3 * 86400000).toISOString(),
        ends_at: null,
        location: "BabaAli Main Training Studio [SAMPLE]",
        is_published: true,
        created_by: adminId,
      },
    ],
    announcements: [
      {
        id: crypto.randomUUID(),
        course_id: null,
        title: "[SAMPLE] Welcome to BabaAli Graphics Service Classes Portal",
        body: "All 10 classes are open! Contact 09121638807 or 09131905488 if you need help.",
        is_pinned: true,
        is_published: true,
        created_by: adminId,
        created_at: now,
      },
    ],
    notifications: [],
    messages: [],
    certificates: [],
    achievements: [],
    payments: [],
  };
}

function readDb(): LocalDbSchema {
  ensureSandboxDirs();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), "utf8");
    return seeded;
  }
  const raw = fs.readFileSync(DB_FILE, "utf8");
  return JSON.parse(raw) as LocalDbSchema;
}

function writeDb(db: LocalDbSchema) {
  ensureSandboxDirs();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

export async function getLocalSessionUserId(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
    if (!token) return null;
    const payload = verifyToken(token);
    if (!payload || typeof payload.userId !== "string") return null;
    return payload.userId;
  } catch {
    return null;
  }
}

export function authenticateLocalUser(email: string, password: string) {
  const db = readDb();
  const normalized = email.trim().toLowerCase();
  const authUser = db.auth_users.find(
    (u) => u.email.toLowerCase() === normalized
  );
  if (!authUser || !verifyPassword(password, authUser.password_hash)) {
    return { error: "Invalid email or password." };
  }
  const profile = db.profiles.find((p) => p.id === authUser.id);
  if (!profile || profile.is_active === false) {
    return { error: "Account is suspended or inactive." };
  }
  return { user: authUser, profile };
}

export function registerLocalStudent(params: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
}) {
  const db = readDb();
  const normalized = params.email.trim().toLowerCase();
  if (db.auth_users.some((u) => u.email.toLowerCase() === normalized)) {
    return { error: "An account with this email already exists." };
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const code = `BGSC-${new Date().getFullYear()}-${id
    .replace(/-/g, "")
    .slice(0, 6)
    .toUpperCase()}`;

  db.auth_users.push({
    id,
    email: normalized,
    password_hash: hashPassword(params.password),
  });

  const profile: Row = {
    id,
    email: normalized,
    full_name: params.fullName.trim(),
    role: "student", // Always student on public registration
    student_code: code,
    phone: params.phone.trim(),
    address: "",
    avatar_url: null,
    theme: "light",
    notification_prefs: { email: true, announcements: true, deadlines: true },
    privacy_accepted_at: now,
    privacy_version: String(
      db.site_settings[0]?.privacy_version ?? DEFAULT_SITE_SETTINGS.privacy_version
    ),
    is_active: true,
    created_at: now,
    updated_at: now,
  };
  db.profiles.push(profile);
  writeDb(db);
  return { id, email: normalized, profile };
}

export function updateLocalPassword(userId: string, newPassword: string) {
  const db = readDb();
  const idx = db.auth_users.findIndex((u) => u.id === userId);
  if (idx === -1) return { error: "User not found." };
  db.auth_users[idx].password_hash = hashPassword(newPassword);
  writeDb(db);
  return { ok: true };
}

export function readLocalSandboxFile(bucket: string, relPath: string) {
  if (!relPath || relPath.includes("..")) return null;
  const fullPath = path.resolve(FILES_DIR, bucket, relPath);
  const bucketRoot = path.resolve(FILES_DIR, bucket);
  if (!fullPath.startsWith(bucketRoot) || !fs.existsSync(fullPath)) {
    return null;
  }
  return fs.readFileSync(fullPath);
}

type TableKey = keyof LocalDbSchema;

function attachRelations(
  db: LocalDbSchema,
  table: TableKey,
  row: Row,
  selectExpr: string
): Row {
  const copy = { ...row };
  if (selectExpr.includes("courses(") && copy.course_id) {
    copy.courses = db.courses.find((c) => c.id === copy.course_id) ?? null;
  }
  if (selectExpr.includes("sections(") && copy.section_id) {
    copy.sections = db.sections.find((s) => s.id === copy.section_id) ?? null;
  }
  if (selectExpr.includes("profiles(")) {
    const targetId = copy.student_id ?? copy.author_id ?? copy.id;
    copy.profiles = db.profiles.find((p) => p.id === targetId) ?? null;
  }
  if (selectExpr.includes("activities(") && copy.activity_id) {
    copy.activities =
      db.activities.find((a) => a.id === copy.activity_id) ?? null;
  }
  if (selectExpr.includes("assignments(") && copy.assignment_id) {
    copy.assignments =
      db.assignments.find((a) => a.id === copy.assignment_id) ?? null;
  }
  if (selectExpr.includes("assessments(") && copy.assessment_id) {
    copy.assessments =
      db.assessments.find((a) => a.id === copy.assessment_id) ?? null;
  }
  void table;
  return copy;
}

const UNIQUE_KEYS: Partial<Record<TableKey, string[]>> = {
  enrollments: ["student_id", "course_id"],
  attendance_records: ["course_id", "student_id", "session_date"],
  activity_submissions: ["activity_id", "student_id"],
  assignment_submissions: ["assignment_id", "student_id"],
  assessment_attempts: ["assessment_id", "student_id"],
  achievements: ["student_id", "badge_key"],
  payments: ["reference"],
  certificates: ["certificate_number"],
};

class LocalQueryBuilder {
  private table: TableKey;
  private mode: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private selectExpr = "*";
  private countMode: string | null = null;
  private headOnly = false;
  private filters: ((row: Row) => boolean)[] = [];
  private orderCol: string | null = null;
  private orderAsc = true;
  private limitCount: number | null = null;
  private singleMode: "none" | "single" | "maybe" = "none";
  private payload: Row | Row[] | null = null;
  private upsertConflict: string | null = null;
  private actingUserId: string | null;
  private isAdminClient: boolean;

  constructor(table: TableKey, actingUserId: string | null, isAdminClient: boolean) {
    this.table = table;
    this.actingUserId = actingUserId;
    this.isAdminClient = isAdminClient;
  }

  select(columns = "*", opts?: { count?: string; head?: boolean }) {
    this.selectExpr = columns;
    if (opts?.count) this.countMode = opts.count;
    if (opts?.head) this.headOnly = true;
    return this;
  }

  insert(data: Row | Row[]) {
    this.mode = "insert";
    this.payload = data;
    return this;
  }

  update(data: Row) {
    this.mode = "update";
    this.payload = data;
    return this;
  }

  upsert(data: Row | Row[], opts?: { onConflict?: string }) {
    this.mode = "upsert";
    this.payload = data;
    this.upsertConflict = opts?.onConflict ?? null;
    return this;
  }

  delete() {
    this.mode = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((row) => row[col] === val);
    return this;
  }

  neq(col: string, val: unknown) {
    this.filters.push((row) => row[col] !== val);
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((row) => vals.includes(row[col]));
    return this;
  }

  not(col: string, op: string, val: unknown) {
    if (op === "is" && val === null) {
      this.filters.push((row) => row[col] !== null && row[col] !== undefined);
    }
    return this;
  }

  or(expr: string) {
    const clauses = expr.split(",").map((part) => {
      const [col, op, val] = part.split(".");
      return { col, op, val };
    });
    this.filters.push((row) =>
      clauses.some((c) => (c.op === "eq" ? String(row[c.col]) === c.val : false))
    );
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderCol = col;
    this.orderAsc = opts?.ascending !== false;
    return this;
  }

  limit(n: number) {
    this.limitCount = n;
    return this;
  }

  single() {
    this.singleMode = "single";
    return this;
  }

  maybeSingle() {
    this.singleMode = "maybe";
    return this;
  }

  private applyRlsFilter(db: LocalDbSchema, rows: Row[]): Row[] {
    if (this.isAdminClient) return rows;
    const uid = this.actingUserId;
    const caller = uid ? db.profiles.find((p) => p.id === uid) : null;
    if (caller?.role === "admin") return rows;

    const isTrainerFor = (cid: unknown) =>
      Boolean(
        uid &&
          caller?.role === "trainer" &&
          db.trainer_courses.some(
            (tc) => tc.trainer_id === uid && tc.course_id === cid
          )
      );

    switch (this.table) {
      case "profiles":
        return uid ? rows.filter((r) => r.id === uid) : [];
      case "login_activity":
        return uid ? rows.filter((r) => r.user_id === uid) : [];
      case "trainer_courses":
        return uid ? rows.filter((r) => r.trainer_id === uid) : [];
      case "enrollments":
        return rows.filter(
          (r) => r.student_id === uid || isTrainerFor(r.course_id)
        );
      case "activity_submissions":
        return rows.filter((r) => {
          if (r.student_id === uid) return true;
          const act = db.activities.find((a) => a.id === r.activity_id);
          return act ? isTrainerFor(act.course_id) : false;
        });
      case "assignment_submissions":
        return rows.filter((r) => {
          if (r.student_id === uid) return true;
          const asg = db.assignments.find((a) => a.id === r.assignment_id);
          return asg ? isTrainerFor(asg.course_id) : false;
        });
      case "assessment_attempts":
        return rows.filter((r) => {
          if (r.student_id === uid) return true;
          const asm = db.assessments.find((a) => a.id === r.assessment_id);
          return asm ? isTrainerFor(asm.course_id) : false;
        });
      case "certificates":
      case "payments":
      case "notifications":
      case "achievements":
        return uid ? rows.filter((r) => r.student_id === uid || r.user_id === uid) : [];
      case "messages":
        return uid
          ? rows.filter((r) => r.sender_id === uid || r.recipient_id === uid)
          : [];
      case "attendance_records":
        return rows.filter(
          (r) => r.student_id === uid || isTrainerFor(r.course_id)
        );
      default:
        return rows;
    }
  }

  private execute() {
    const db = readDb();
    const now = new Date().toISOString();
    const list = db[this.table] as Row[];

    if (this.mode === "select") {
      let rows = this.applyRlsFilter(db, list);
      for (const fn of this.filters) rows = rows.filter(fn);
      if (this.orderCol) {
        const col = this.orderCol;
        const dir = this.orderAsc ? 1 : -1;
        rows = [...rows].sort((a, b) => {
          const av = a[col];
          const bv = b[col];
          if (typeof av === "number" && typeof bv === "number") {
            return (av - bv) * dir;
          }
          return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
        });
      }
      const totalCount = rows.length;
      if (this.limitCount !== null) rows = rows.slice(0, this.limitCount);
      const enriched = this.headOnly
        ? null
        : rows.map((r) => attachRelations(db, this.table, r, this.selectExpr));

      if (this.singleMode === "single") {
        const first = enriched?.[0] ?? null;
        return first
          ? { data: first, error: null, count: totalCount }
          : { data: null, error: { message: "Not found" }, count: 0 };
      }
      if (this.singleMode === "maybe") {
        return { data: enriched?.[0] ?? null, error: null, count: totalCount };
      }
      return {
        data: enriched,
        error: null,
        count: this.countMode ? totalCount : undefined,
      };
    }

    if (this.mode === "insert" || this.mode === "upsert") {
      const items = Array.isArray(this.payload)
        ? this.payload
        : [this.payload ?? {}];
      const conflictCols = this.upsertConflict
        ? this.upsertConflict.split(",").map((s) => s.trim())
        : UNIQUE_KEYS[this.table] ?? [];

      const inserted: Row[] = [];
      for (const rawItem of items) {
        const item: Row = {
          id: rawItem.id ?? crypto.randomUUID(),
          created_at: rawItem.created_at ?? now,
          updated_at: now,
          ...rawItem,
        };

        if (this.mode === "upsert" && conflictCols.length > 0) {
          const existingIdx = list.findIndex((existing) =>
            conflictCols.every((col) => existing[col] === item[col])
          );
          if (existingIdx !== -1) {
            list[existingIdx] = { ...list[existingIdx], ...item, id: list[existingIdx].id };
            inserted.push(list[existingIdx]);
            continue;
          }
        }
        list.push(item);
        inserted.push(item);
      }
      writeDb(db);
      if (this.singleMode === "single" || this.singleMode === "maybe") {
        return { data: inserted[0] ?? null, error: null };
      }
      return { data: inserted, error: null };
    }

    if (this.mode === "update") {
      const updates = (this.payload as Row) ?? {};
      // Prevent student role escalation even in local sandbox
      if (this.table === "profiles" && !this.isAdminClient) {
        const caller = db.profiles.find((p) => p.id === this.actingUserId);
        if (caller?.role !== "admin" && "role" in updates && updates.role !== caller?.role) {
          return {
            data: null,
            error: { message: "Students and trainers cannot change their role" },
          };
        }
      }

      const updatedRows: Row[] = [];
      for (let i = 0; i < list.length; i++) {
        if (this.filters.every((fn) => fn(list[i]))) {
          list[i] = { ...list[i], ...updates, updated_at: now };
          updatedRows.push(list[i]);
        }
      }
      writeDb(db);
      if (this.singleMode === "single" || this.singleMode === "maybe") {
        return { data: updatedRows[0] ?? null, error: null };
      }
      return { data: updatedRows, error: null };
    }

    if (this.mode === "delete") {
      const remaining = list.filter((row) => !this.filters.every((fn) => fn(row)));
      (db[this.table] as Row[]) = remaining;
      writeDb(db);
      return { data: null, error: null };
    }

    return { data: null, error: null };
  }

  then<TResult1 = unknown, TResult2 = never>(
    onfulfilled?: ((value: ReturnType<LocalQueryBuilder["execute"]>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

export function createLocalSupabaseClient(opts: {
  actingUserId: string | null;
  isAdminClient: boolean;
}) {
  return {
    from(table: TableKey) {
      return new LocalQueryBuilder(table, opts.actingUserId, opts.isAdminClient);
    },
    auth: {
      async getUser() {
        if (!opts.actingUserId) return { data: { user: null }, error: null };
        const db = readDb();
        const user = db.auth_users.find((u) => u.id === opts.actingUserId);
        if (!user) return { data: { user: null }, error: null };
        return {
          data: { user: { id: user.id, email: user.email } },
          error: null,
        };
      },
      admin: {
        async createUser(params: {
          email: string;
          password: string;
          user_metadata?: { full_name?: string };
        }) {
          const db = readDb();
          const email = params.email.trim().toLowerCase();
          if (db.auth_users.some((u) => u.email === email)) {
            return { data: { user: null }, error: { message: "Email already exists." } };
          }
          const id = crypto.randomUUID();
          const now = new Date().toISOString();
          db.auth_users.push({
            id,
            email,
            password_hash: hashPassword(params.password),
          });
          db.profiles.push({
            id,
            email,
            full_name: params.user_metadata?.full_name ?? "",
            role: "student",
            student_code: `BGSC-${new Date().getFullYear()}-${id
              .replace(/-/g, "")
              .slice(0, 6)
              .toUpperCase()}`,
            phone: "",
            address: "",
            avatar_url: null,
            theme: "light",
            notification_prefs: { email: true, announcements: true, deadlines: true },
            privacy_accepted_at: null,
            privacy_version: null,
            is_active: true,
            created_at: now,
            updated_at: now,
          });
          writeDb(db);
          return { data: { user: { id, email } }, error: null };
        },
      },
    },
    storage: {
      from(bucket: string) {
        return {
          async upload(objectPath: string, data: ArrayBuffer) {
            const target = path.resolve(FILES_DIR, bucket, objectPath);
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, Buffer.from(data));
            return { data: { path: objectPath }, error: null };
          },
          getPublicUrl(objectPath: string) {
            const token = signToken({
              bucket,
              path: objectPath,
              exp: Date.now() + 365 * 86400000,
            });
            return {
              data: {
                publicUrl: `/api/files/local?bucket=${encodeURIComponent(
                  bucket
                )}&path=${encodeURIComponent(objectPath)}&token=${encodeURIComponent(
                  token
                )}`,
              },
            };
          },
          async createSignedUrl(objectPath: string, expiresInSeconds: number) {
            const token = signToken({
              bucket,
              path: objectPath,
              exp: Date.now() + expiresInSeconds * 1000,
            });
            return {
              data: {
                signedUrl: `/api/files/local?bucket=${encodeURIComponent(
                  bucket
                )}&path=${encodeURIComponent(objectPath)}&token=${encodeURIComponent(
                  token
                )}`,
              },
              error: null,
            };
          },
          async remove(paths: string[]) {
            for (const p of paths) {
              const target = path.resolve(FILES_DIR, bucket, p);
              if (fs.existsSync(target)) fs.unlinkSync(target);
            }
            return { data: null, error: null };
          },
        };
      },
    },
  };
}
