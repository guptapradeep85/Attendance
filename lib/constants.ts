export const INSTITUTION_NAME =
  process.env.INSTITUTION_NAME ??
  "AJAY KUMAR GARG ENGINEERING COLLEGE, GHAZIABAD";
export const DEPARTMENT_NAME =
  process.env.DEPARTMENT_NAME ??
  "Department of Computer Science and Engineering";
export const DEFAULT_TIMEZONE = process.env.DEFAULT_TIMEZONE ?? "Asia/Kolkata";

export const YEAR_LEVELS = ["2nd Year", "3rd Year", "4th Year"] as const;
export type YearLevel = (typeof YEAR_LEVELS)[number];

export const SEMESTERS = ["III", "IV", "V", "VI", "VII", "VIII"] as const;

export const SECTION_NAMES = [
  "CS-1",
  "CS-2",
  "CS-3",
  "CSE-1",
  "CSE-2",
  "CSE-3",
  "CSE(AIML)-1",
  "CSE(AIML)-2",
  "CSE(DS)-1",
  "CSE(DS)-2",
  "AIML",
  "CS(HINDI)",
] as const;

export const SUBJECT_TYPES = [
  "Theory",
  "Lab",
  "Elective",
  "Audit",
  "Internship",
  "Project",
] as const;
export type SubjectType = (typeof SUBJECT_TYPES)[number];

export const ATTENDANCE_STATUSES = ["P", "A", "PC"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const SUB_BATCHES = ["A", "B", "C", "D"] as const;
export type SubBatch = (typeof SUB_BATCHES)[number];

export const FOLLOWUP_STATUSES = [
  "Pending",
  "Student Contacted",
  "Parent Contacted",
  "Mentor Informed",
  "HOD Informed",
  "Resolved",
] as const;

export const LOW_ATTENDANCE_DEFAULT = 75;

export function formatIndiaDate(
  value: string | Date,
  options?: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: DEFAULT_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  }).format(typeof value === "string" ? new Date(value) : value);
}

export function todayInIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
