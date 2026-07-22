import { existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import * as XLSX from "xlsx";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.",
  );
}

const workbookPath = path.resolve(process.cwd(), "SUBJECT LIST.xlsx");
if (!existsSync(workbookPath)) {
  throw new Error(`Subject workbook not found: ${workbookPath}`);
}

type SourceRow = {
  Year?: unknown;
  Sem?: unknown;
  "Sub Code"?: unknown;
  "Subject Name"?: unknown;
  Type?: unknown;
};

const workbook = XLSX.readFile(workbookPath);
const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
const sourceRows = XLSX.utils.sheet_to_json<SourceRow>(firstSheet, {
  defval: "",
});
const deduped = new Map<string, Record<string, unknown>>();

sourceRows.forEach((row, index) => {
  const yearLevel = String(row.Year || "").trim();
  const semester = String(row.Sem || "").trim();
  const subjectCode = String(row["Sub Code"] || "")
    .trim()
    .toUpperCase();
  const subjectName = String(row["Subject Name"] || "").trim();
  const subjectType = String(row.Type || "Theory").trim();
  if (!yearLevel || !semester || !subjectCode || !subjectName) {
    throw new Error(`Incomplete subject row at workbook line ${index + 2}.`);
  }
  const key = `${yearLevel}|${semester}|${subjectCode}`;
  deduped.set(key, {
    year_level: yearLevel,
    semester,
    subject_code: subjectCode,
    subject_name: subjectName,
    subject_type: subjectType,
    batch_based: subjectType.toLowerCase() === "lab",
    is_active: true,
  });
});

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { error } = await supabase
  .from("subjects")
  .upsert([...deduped.values()], {
    onConflict: "year_level,semester,subject_code",
  });
if (error) throw error;

console.log(
  `Seeded ${deduped.size} unique subjects from ${sourceRows.length} workbook rows.`,
);
