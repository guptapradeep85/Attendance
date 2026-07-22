import { describe, expect, it } from "vitest";
import {
  absentInLastTwo,
  attendancePercentage,
  consecutiveAbsences,
  eligibleForGroup,
  filterLowAttendance,
  generateLabBatches,
  isDuplicateSession,
  summarizeAttendance,
} from "@/lib/attendance";

describe("attendance calculations", () => {
  it("calculates percentages and safely handles zero classes", () => {
    expect(attendancePercentage(3, 4)).toBe(75);
    expect(attendancePercentage(0, 0)).toBe(0);
  });

  it("counts both P and PC as present", () => {
    const summary = summarizeAttendance(["P", "PC", "A", null]);
    expect(summary).toMatchObject({
      P: 1,
      PC: 1,
      A: 1,
      unmarked: 1,
      conducted: 3,
      present: 2,
    });
    expect(summary.percentage).toBeCloseTo(66.6667, 4);
  });

  it("filters low attendance strictly below the threshold", () => {
    const rows = [
      {
        studentId: "at-limit",
        P: 3,
        PC: 0,
        A: 1,
        conducted: 4,
        percentage: 75,
      },
      { studentId: "low", P: 2, PC: 0, A: 2, conducted: 4, percentage: 50 },
      { studentId: "none", P: 0, PC: 0, A: 0, conducted: 0, percentage: 0 },
    ];
    expect(filterLowAttendance(rows, 75).map((row) => row.studentId)).toEqual([
      "low",
    ]);
  });

  it("counts only the newest consecutive absences", () => {
    expect(consecutiveAbsences(["A", "A", "PC", "A"])).toBe(2);
  });

  it("finds students absent in both latest finalized classes", () => {
    const result = absentInLastTwo([
      {
        id: "older",
        attendanceDate: "2026-07-20",
        statuses: { s1: "A", s2: "A" },
      },
      {
        id: "latest",
        attendanceDate: "2026-07-22",
        statuses: { s1: "A", s2: "PC" },
      },
    ]);
    expect(result.insufficient).toBe(false);
    expect(result.studentIds).toEqual(["s1"]);
  });

  it("reports insufficient data when fewer than two classes are finalized", () => {
    const result = absentInLastTwo([
      { id: "only", attendanceDate: "2026-07-22", statuses: { s1: "A" } },
    ]);
    expect(result.insufficient).toBe(true);
  });

  it("detects duplicate sessions by assignment, date, and normalized period", () => {
    const sessions = [
      { facultyAssignmentId: "a1", attendanceDate: "2026-07-22", period: "P2" },
    ];
    expect(
      isDuplicateSession(
        {
          facultyAssignmentId: "a1",
          attendanceDate: "2026-07-22",
          period: " P2 ",
        },
        sessions,
      ),
    ).toBe(true);
    expect(
      isDuplicateSession(
        {
          facultyAssignmentId: "a1",
          attendanceDate: "2026-07-22",
          period: "P3",
        },
        sessions,
      ),
    ).toBe(false);
  });
});

describe("roster selection and lab batches", () => {
  it("includes every student in theory and only matching halves in labs", () => {
    expect(eligibleForGroup("D", "theory")).toBe(true);
    expect(eligibleForGroup("A", "lab_ab")).toBe(true);
    expect(eligibleForGroup("C", "lab_ab")).toBe(false);
    expect(eligibleForGroup("D", "lab_cd")).toBe(true);
  });

  it("generates four balanced batches in serial-number order", () => {
    const students = Array.from({ length: 10 }, (_, index) => ({
      id: `s${index + 1}`,
      rollNumber: `R${index + 1}`,
      serialNumber: index + 1,
    }));
    const generated = generateLabBatches(students);
    const counts = generated.reduce<Record<string, number>>((acc, row) => {
      acc[row.batch] = (acc[row.batch] || 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({ A: 3, B: 3, C: 2, D: 2 });
    expect(generated.map((row) => row.batch)).toEqual([
      "A",
      "A",
      "A",
      "B",
      "B",
      "B",
      "C",
      "C",
      "D",
      "D",
    ]);
  });
});
