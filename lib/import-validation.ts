import { z } from "zod";
import { SECTION_NAMES, SUB_BATCHES, type SubBatch } from "@/lib/constants";

const headingAliases: Record<string, string[]> = {
  roll_number: [
    "rollnumber",
    "rollno",
    "universityrollnumber",
    "universityrollno",
    "universityroll",
  ],
  name: ["studentname", "student", "nameofstudent", "name"],
  serial_number: ["serialnumber", "serialno", "slno", "sno"],
  university_roll_number: ["universityrollnumber", "universityrollno"],
  admission_number: ["admissionnumber", "admissionno"],
  year_level: ["year", "yearlevel"],
  semester: ["semester", "sem"],
  programme: ["programme", "program", "branch"],
  section_name: ["section", "sec"],
  sub_batch: ["batch", "subbatch"],
  admission_type: ["admissiontype", "entrytype"],
  email: ["email", "emailaddress"],
  phone: ["phone", "mobile", "mobilenumber", "phonenumber"],
  active: ["active", "activestatus", "status"],
};

export function normalizeHeading(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function detectColumnMapping(headings: unknown[]) {
  const result: Record<string, number> = {};
  headings.forEach((heading, index) => {
    const normalized = normalizeHeading(heading);
    Object.entries(headingAliases).forEach(([field, aliases]) => {
      if (result[field] === undefined && aliases.includes(normalized))
        result[field] = index;
    });
  });
  return result;
}

const importedStudentSchema = z.object({
  rollNumber: z.string().trim().min(1, "Roll number is required").max(50),
  name: z.string().trim().min(1, "Student name is required").max(160),
  serialNumber: z.number().int().positive().nullable().optional(),
  universityRollNumber: z.string().trim().max(50).nullable().optional(),
  admissionNumber: z.string().trim().max(50).nullable().optional(),
  yearLevel: z.string().trim().max(30).nullable().optional(),
  semester: z.string().trim().max(20).nullable().optional(),
  programme: z.string().trim().max(60).nullable().optional(),
  sectionName: z.string().trim().max(40).nullable().optional(),
  subBatch: z.enum(SUB_BATCHES).nullable().optional(),
  admissionType: z.string().trim().max(50).nullable().optional(),
  email: z.email().nullable().optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Invalid phone number")
    .nullable()
    .optional()
    .or(z.literal("")),
  active: z.boolean().default(true),
});

export type ImportedStudent = z.infer<typeof importedStudentSchema>;

export type ImportIssue = {
  row: number;
  code:
    | "missing_roll"
    | "missing_name"
    | "duplicate_roll"
    | "invalid_batch"
    | "invalid_row";
  message: string;
};

function optionalString(value: unknown) {
  const stringValue = String(value ?? "").trim();
  return stringValue || null;
}

export function validateImportedRows(
  rows: unknown[][],
  mapping: Record<string, number>,
  defaults?: {
    sectionName?: string;
    yearLevel?: string;
    semester?: string;
    programme?: string;
  },
) {
  const valid: ImportedStudent[] = [];
  const issues: ImportIssue[] = [];
  const seen = new Set<string>();

  rows.forEach((row, rowIndex) => {
    const rowNumber = rowIndex + 2;
    const rollNumber = optionalString(row[mapping.roll_number]);
    const name = optionalString(row[mapping.name]);
    if (!rollNumber) {
      issues.push({
        row: rowNumber,
        code: "missing_roll",
        message: "Missing roll number",
      });
      return;
    }
    if (!name) {
      issues.push({
        row: rowNumber,
        code: "missing_name",
        message: "Missing student name",
      });
      return;
    }
    const rollKey = rollNumber.toUpperCase();
    if (seen.has(rollKey)) {
      issues.push({
        row: rowNumber,
        code: "duplicate_roll",
        message: `Duplicate roll number ${rollNumber}`,
      });
      return;
    }
    seen.add(rollKey);

    const rawBatch =
      optionalString(row[mapping.sub_batch])?.toUpperCase() ?? null;
    if (rawBatch && !SUB_BATCHES.includes(rawBatch as SubBatch)) {
      issues.push({
        row: rowNumber,
        code: "invalid_batch",
        message: `Batch must be A, B, C, or D`,
      });
      return;
    }

    const rawSection =
      optionalString(row[mapping.section_name]) ??
      defaults?.sectionName ??
      null;
    const sectionName =
      rawSection &&
      SECTION_NAMES.includes(rawSection as (typeof SECTION_NAMES)[number])
        ? rawSection
        : rawSection;
    const serialRaw = row[mapping.serial_number];
    const serialNumber =
      serialRaw === undefined || serialRaw === null || serialRaw === ""
        ? null
        : Number(serialRaw);
    const activeRaw = normalizeHeading(row[mapping.active]);

    const candidate = importedStudentSchema.safeParse({
      rollNumber,
      name,
      serialNumber:
        Number.isInteger(serialNumber) && Number(serialNumber) > 0
          ? Number(serialNumber)
          : null,
      universityRollNumber: optionalString(row[mapping.university_roll_number]),
      admissionNumber: optionalString(row[mapping.admission_number]),
      yearLevel:
        optionalString(row[mapping.year_level]) ?? defaults?.yearLevel ?? null,
      semester:
        optionalString(row[mapping.semester]) ?? defaults?.semester ?? null,
      programme:
        optionalString(row[mapping.programme]) ?? defaults?.programme ?? null,
      sectionName,
      subBatch: rawBatch,
      admissionType: optionalString(row[mapping.admission_type]),
      email: optionalString(row[mapping.email]),
      phone: optionalString(row[mapping.phone]),
      active: !["inactive", "no", "false", "0"].includes(activeRaw),
    });

    if (!candidate.success) {
      issues.push({
        row: rowNumber,
        code: "invalid_row",
        message: candidate.error.issues
          .map((issue) => issue.message)
          .join("; "),
      });
      return;
    }
    valid.push(candidate.data);
  });

  return { valid, issues };
}
