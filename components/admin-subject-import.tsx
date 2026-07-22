"use client";

import { useRef, useTransition } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { importSubjectsAction } from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";

export function AdminSubjectImport() {
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  async function read(file: File) {
    try {
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[workbook.SheetNames[0]],
        { defval: "" },
      );
      const normalized = rows.map((row) => ({
        year_level: String(row.Year || row.year || "").trim(),
        semester: String(row.Sem || row.Semester || row.semester || "").trim(),
        subject_code: String(
          row["Sub Code"] || row["Subject Code"] || row.subject_code || "",
        ).trim(),
        subject_name: String(
          row["Subject Name"] || row.subject_name || "",
        ).trim(),
        subject_type: String(
          row.Type || row["Subject Type"] || row.subject_type || "",
        ).trim(),
      }));

      startTransition(async () => {
        const result = await importSubjectsAction(normalized);
        if (result.ok) {
          toast.success(
            `Imported ${result.unique} unique subjects from ${result.source} rows`,
          );
        } else {
          toast.error(result.error);
        }
      });
    } catch {
      toast.error("The subject workbook could not be read.");
    }
  }

  return (
    <>
      <input
        ref={input}
        hidden
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void read(file);
          event.currentTarget.value = "";
        }}
      />
      <Button
        type="button"
        variant="secondary"
        disabled={pending}
        onClick={() => input.current?.click()}
      >
        <Upload className="size-4" />
        Import subject workbook
      </Button>
      <a
        href="/api/exports/subjects"
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
      >
        <Download className="size-4" />
        Download current master
      </a>
    </>
  );
}
