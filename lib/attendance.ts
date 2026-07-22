import type { AttendanceStatus, SubBatch } from "@/lib/constants";

export type StatusCounts = {
  P: number;
  PC: number;
  A: number;
  unmarked: number;
  conducted: number;
  present: number;
  percentage: number;
};

export function attendancePercentage(present: number, conducted: number) {
  if (
    !Number.isFinite(present) ||
    !Number.isFinite(conducted) ||
    conducted <= 0
  )
    return 0;
  return Math.max(0, Math.min(100, (present / conducted) * 100));
}

export function summarizeAttendance(
  statuses: Array<AttendanceStatus | null | undefined>,
): StatusCounts {
  const counts = statuses.reduce(
    (acc, status) => {
      if (status === "P" || status === "PC" || status === "A") acc[status] += 1;
      else acc.unmarked += 1;
      return acc;
    },
    { P: 0, PC: 0, A: 0, unmarked: 0 },
  );
  const conducted = counts.P + counts.PC + counts.A;
  const present = counts.P + counts.PC;
  return {
    ...counts,
    conducted,
    present,
    percentage: attendancePercentage(present, conducted),
  };
}

export type StudentAttendanceSummary = {
  studentId: string;
  P: number;
  PC: number;
  A: number;
  conducted: number;
  percentage: number;
};

export function filterLowAttendance(
  rows: StudentAttendanceSummary[],
  threshold = 75,
) {
  const normalizedThreshold = Math.max(0, Math.min(100, threshold));
  return rows
    .filter((row) => row.conducted > 0 && row.percentage < normalizedThreshold)
    .sort(
      (a, b) =>
        a.percentage - b.percentage || a.studentId.localeCompare(b.studentId),
    );
}

export function consecutiveAbsences(statusesNewestFirst: AttendanceStatus[]) {
  let count = 0;
  for (const status of statusesNewestFirst) {
    if (status !== "A") break;
    count += 1;
  }
  return count;
}

export type FinalizedClass = {
  id: string;
  attendanceDate: string;
  statuses: Record<string, AttendanceStatus>;
};

export function absentInLastTwo(finalizedSessions: FinalizedClass[]) {
  const sessions = [...finalizedSessions]
    .sort(
      (a, b) =>
        b.attendanceDate.localeCompare(a.attendanceDate) ||
        b.id.localeCompare(a.id),
    )
    .slice(0, 2);
  if (sessions.length < 2)
    return {
      insufficient: true as const,
      sessions,
      studentIds: [] as string[],
    };

  const studentIds = Object.keys(sessions[0].statuses).filter(
    (studentId) =>
      sessions[0].statuses[studentId] === "A" &&
      sessions[1].statuses[studentId] === "A",
  );
  return { insufficient: false as const, sessions, studentIds };
}

export type SessionIdentity = {
  facultyAssignmentId: string;
  attendanceDate: string;
  period?: string | null;
};

export function isDuplicateSession(
  candidate: SessionIdentity,
  sessions: SessionIdentity[],
) {
  return sessions.some(
    (session) =>
      session.facultyAssignmentId === candidate.facultyAssignmentId &&
      session.attendanceDate === candidate.attendanceDate &&
      (session.period?.trim() || "") === (candidate.period?.trim() || ""),
  );
}

export type BatchStudent = {
  id: string;
  rollNumber: string;
  serialNumber?: number | null;
  batch?: SubBatch | null;
};

function naturalCompare(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function generateLabBatches(students: BatchStudent[]) {
  const sorted = [...students].sort((a, b) => {
    const serialA = a.serialNumber ?? Number.MAX_SAFE_INTEGER;
    const serialB = b.serialNumber ?? Number.MAX_SAFE_INTEGER;
    return serialA - serialB || naturalCompare(a.rollNumber, b.rollNumber);
  });

  const assignments = new Map<string, SubBatch>();
  const baseSize = Math.floor(sorted.length / 4);
  const remainder = sorted.length % 4;
  const sizes = [0, 1, 2, 3].map(
    (index) => baseSize + (index < remainder ? 1 : 0),
  );
  const batches: SubBatch[] = ["A", "B", "C", "D"];
  let cursor = 0;

  batches.forEach((batch, index) => {
    for (let offset = 0; offset < sizes[index]; offset += 1) {
      const student = sorted[cursor + offset];
      if (student) assignments.set(student.id, batch);
    }
    cursor += sizes[index];
  });

  return sorted.map((student) => ({
    ...student,
    batch: student.batch ?? assignments.get(student.id)!,
  }));
}

export function eligibleForGroup(
  batch: SubBatch | null,
  groupType: "theory" | "lab_ab" | "lab_cd",
) {
  if (groupType === "theory") return true;
  if (groupType === "lab_ab") return batch === "A" || batch === "B";
  return batch === "C" || batch === "D";
}
