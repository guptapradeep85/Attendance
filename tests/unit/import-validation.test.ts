import { describe, expect, it } from "vitest";
import {
  detectColumnMapping,
  normalizeHeading,
  validateImportedRows,
} from "@/lib/import-validation";

describe("Excel/CSV import validation", () => {
  it("normalizes common spreadsheet headers", () => {
    expect(normalizeHeading(" University Roll No. ")).toBe("universityrollno");
    expect(
      detectColumnMapping(["S.No", "Roll No", "Student Name", "Batch"]),
    ).toEqual({
      serial_number: 0,
      roll_number: 1,
      name: 2,
      sub_batch: 3,
    });
  });

  it("accepts valid rows and applies active-state normalization", () => {
    const mapping = detectColumnMapping([
      "Roll No",
      "Student Name",
      "Batch",
      "Email",
      "Status",
    ]);
    const result = validateImportedRows(
      [["2201", "Aarav Singh", "A", "aarav@example.edu", "Active"]],
      mapping,
      { sectionName: "CS-2", yearLevel: "2nd Year", semester: "III" },
    );
    expect(result.issues).toEqual([]);
    expect(result.valid[0]).toMatchObject({
      rollNumber: "2201",
      name: "Aarav Singh",
      subBatch: "A",
      active: true,
    });
  });

  it("rejects duplicate roll numbers case-insensitively", () => {
    const mapping = detectColumnMapping(["Roll No", "Student Name"]);
    const result = validateImportedRows(
      [
        ["CS-001", "Student One"],
        ["cs-001", "Student Duplicate"],
      ],
      mapping,
    );
    expect(result.valid).toHaveLength(1);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ row: 3, code: "duplicate_roll" }),
    );
  });

  it("reports missing fields and invalid lab batches", () => {
    const mapping = detectColumnMapping(["Roll No", "Student Name", "Batch"]);
    const result = validateImportedRows(
      [
        ["", "No Roll", "A"],
        ["2202", "", "B"],
        ["2203", "Invalid Batch", "E"],
      ],
      mapping,
    );
    expect(result.issues.map((issue) => issue.code)).toEqual([
      "missing_roll",
      "missing_name",
      "invalid_batch",
    ]);
  });
});
