import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const directory = path.resolve(process.cwd(), "supabase", "migrations");
const files = (await readdir(directory))
  .filter((file) => file.endsWith(".sql"))
  .sort();
if (!files.length) throw new Error("No Supabase migrations were found.");

const requiredFragments = [
  "enable row level security",
  "create policy",
  "create or replace function public.save_attendance_session",
  "create or replace function public.import_students",
  "create or replace view public.attendance_summary",
  "grant execute",
];

for (const file of files) {
  const sql = await readFile(path.join(directory, file), "utf8");
  if (sql.includes("\u0000")) throw new Error(`${file} contains null bytes.`);
  if ((sql.match(/\$\$/g) || []).length % 2 !== 0) {
    throw new Error(`${file} has an unbalanced dollar-quoted block.`);
  }
  const securityDefinerCount = (sql.match(/security definer/gi) || []).length;
  const securedSearchPathCount = (
    sql.match(/security definer\s+set search_path/gi) || []
  ).length;
  if (securityDefinerCount !== securedSearchPathCount) {
    throw new Error(
      `${file} has a SECURITY DEFINER function without an explicit search_path.`,
    );
  }
}

const combined = (
  await Promise.all(
    files.map((file) => readFile(path.join(directory, file), "utf8")),
  )
)
  .join("\n")
  .toLowerCase();
for (const fragment of requiredFragments) {
  if (!combined.includes(fragment)) {
    throw new Error(`Migration set is missing required fragment: ${fragment}`);
  }
}

const enabledTables = new Set(
  [
    ...combined.matchAll(
      /alter table public\.([a-z_]+) enable row level security/g,
    ),
  ].map((match) => match[1]),
);
const protectedTables = [
  "profiles",
  "academic_sessions",
  "class_groups",
  "subjects",
  "faculty_assignments",
  "students",
  "enrollments",
  "attendance_sessions",
  "attendance_records",
  "followups",
  "imports",
  "audit_logs",
  "app_settings",
];
const missingRls = protectedTables.filter((table) => !enabledTables.has(table));
if (missingRls.length) {
  throw new Error(`RLS is not enabled on: ${missingRls.join(", ")}`);
}

console.log(
  `Validated ${files.length} migration file(s); ${protectedTables.length} sensitive tables have RLS enabled.`,
);
