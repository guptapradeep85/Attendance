"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { importStudentsAction } from "@/app/(app)/imports/actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { generateLabBatches } from "@/lib/attendance";
import {
  detectColumnMapping,
  validateImportedRows,
  type ImportIssue,
  type ImportedStudent,
} from "@/lib/import-validation";

type GroupOption = { id: string; label: string; groupType: "theory" | "lab" };
type ParsedWorkbook = {
  fileName: string;
  sheetNames: string[];
  sheets: Record<string, unknown[][]>;
};

export function ImportWizard({ groups }: { groups: GroupOption[] }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [groupId, setGroupId] = useState(groups[0]?.id ?? "");
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [sheetName, setSheetName] = useState("");
  const [headerRow, setHeaderRow] = useState(0);
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const [validated, setValidated] = useState<{
    valid: ImportedStudent[];
    issues: ImportIssue[];
  } | null>(null);
  const [summary, setSummary] = useState<{
    added: number;
    updated: number;
    skipped: number;
    total: number;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const selectedGrid = workbook && sheetName ? workbook.sheets[sheetName] : [];
  const headings = selectedGrid[headerRow] ?? [];

  async function readFile(file: File) {
    if (!/\.(xlsx|xls|csv)$/i.test(file.name))
      return toast.error("Choose an .xlsx, .xls, or .csv file.");
    if (file.size > 10 * 1024 * 1024)
      return toast.error("The import file must be smaller than 10 MB.");
    try {
      const XLSX = await import("xlsx");
      const data = await file.arrayBuffer();
      const parsed = XLSX.read(data, { type: "array", cellDates: true });
      const sheets = Object.fromEntries(
        parsed.SheetNames.map((name) => [
          name,
          XLSX.utils.sheet_to_json<unknown[]>(parsed.Sheets[name], {
            header: 1,
            defval: "",
            raw: false,
          }),
        ]),
      );
      const firstSheet = parsed.SheetNames[0];
      const grid = sheets[firstSheet] ?? [];
      let detectedHeader = 0;
      for (let index = 0; index < Math.min(grid.length, 15); index += 1) {
        const detected = detectColumnMapping(grid[index] ?? []);
        if (detected.roll_number !== undefined && detected.name !== undefined) {
          detectedHeader = index;
          break;
        }
      }
      setWorkbook({
        fileName: file.name,
        sheetNames: parsed.SheetNames,
        sheets,
      });
      setSheetName(firstSheet);
      setHeaderRow(detectedHeader);
      setMapping(detectColumnMapping(grid[detectedHeader] ?? []));
      setValidated(null);
      setSummary(null);
    } catch {
      toast.error(
        "The workbook could not be read. Check that it is a valid Excel or CSV file.",
      );
    }
  }

  function changeSheet(name: string) {
    const grid = workbook?.sheets[name] ?? [];
    let detectedHeader = 0;
    for (let index = 0; index < Math.min(grid.length, 15); index += 1) {
      const found = detectColumnMapping(grid[index] ?? []);
      if (found.roll_number !== undefined && found.name !== undefined) {
        detectedHeader = index;
        break;
      }
    }
    setSheetName(name);
    setHeaderRow(detectedHeader);
    setMapping(detectColumnMapping(grid[detectedHeader] ?? []));
    setValidated(null);
  }

  function validate() {
    if (mapping.roll_number === undefined || mapping.name === undefined)
      return toast.error("Map both Roll Number and Student Name columns.");
    const result = validateImportedRows(
      selectedGrid.slice(headerRow + 1),
      mapping,
    );
    const withBatches = generateLabBatches(
      result.valid.map((student) => ({
        id: student.rollNumber,
        rollNumber: student.rollNumber,
        serialNumber: student.serialNumber,
        batch: student.subBatch,
      })),
    ).map((student) => ({
      ...result.valid.find((item) => item.rollNumber === student.rollNumber)!,
      subBatch: student.batch,
    }));
    setValidated({ valid: withBatches, issues: result.issues });
    if (!withBatches.length) toast.error("No valid student rows were found.");
  }

  function save() {
    if (!validated?.valid.length || !workbook) return;
    startTransition(async () => {
      const result = await importStudentsAction({
        classGroupId: groupId,
        fileName: workbook.fileName,
        students: validated.valid,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSummary(result.summary);
      toast.success("Student roster imported");
    });
  }

  if (!groups.length)
    return (
      <div className="card-surface p-8 text-center">
        <AlertTriangle className="mx-auto size-8 text-amber-700" />
        <h2 className="mt-3 font-bold">No class groups available</h2>
        <p className="mt-1 text-sm text-slate-600">
          Create a class group or ask the Super Admin to assign one first.
        </p>
      </div>
    );

  return (
    <div className="space-y-4">
      <section className="card-surface p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <label className="text-sm font-semibold text-slate-800">
            <span className="mb-1.5 block">Target class group</span>
            <Select
              value={groupId}
              onChange={(event) => setGroupId(event.target.value)}
            >
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.label}
                </option>
              ))}
            </Select>
          </label>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/templates/students"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800"
            >
              <Download className="size-4" />
              Download template
            </a>
            <Button onClick={() => fileInput.current?.click()}>
              <Upload className="size-4" />
              Choose file
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void readFile(file);
                event.target.value = "";
              }}
            />
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Theory roster imports automatically preview A/B/C/D sub-batches and
          create the section’s (A+B) and (C+D) laboratory groups. Existing
          attendance is never deleted.
        </p>
      </section>
      {workbook ? (
        <section className="card-surface p-5">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="mt-0.5 size-6 text-blue-700" />
            <div>
              <h2 className="font-bold text-slate-900">{workbook.fileName}</h2>
              <p className="text-xs text-slate-500">
                {selectedGrid.length} detected rows
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <label className="text-sm font-semibold">
              Worksheet
              <Select
                className="mt-1.5"
                value={sheetName}
                onChange={(event) => changeSheet(event.target.value)}
              >
                {workbook.sheetNames.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </Select>
            </label>
            <label className="text-sm font-semibold">
              Header row
              <Select
                className="mt-1.5"
                value={headerRow}
                onChange={(event) => {
                  const index = Number(event.target.value);
                  setHeaderRow(index);
                  setMapping(detectColumnMapping(selectedGrid[index] ?? []));
                  setValidated(null);
                }}
              >
                {selectedGrid.slice(0, 15).map((_, index) => (
                  <option key={index} value={index}>
                    Row {index + 1}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["roll_number", "Roll Number *"],
              ["name", "Student Name *"],
              ["serial_number", "Serial Number"],
              ["sub_batch", "Batch"],
            ].map(([field, label]) => (
              <label key={field} className="text-xs font-bold text-slate-700">
                {label}
                <Select
                  className="mt-1"
                  value={mapping[field] ?? ""}
                  onChange={(event) => {
                    setMapping((current) => ({
                      ...current,
                      [field]: Number(event.target.value),
                    }));
                    setValidated(null);
                  }}
                >
                  <option value="">Not mapped</option>
                  {headings.map((heading, index) => (
                    <option key={index} value={index}>
                      {String(heading || `Column ${index + 1}`)}
                    </option>
                  ))}
                </Select>
              </label>
            ))}
          </div>
          <Button className="mt-5" onClick={validate}>
            Validate & preview <ArrowRight className="size-4" />
          </Button>
        </section>
      ) : null}
      {validated ? (
        <section className="card-surface overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Import preview</h2>
              <p className="text-xs text-slate-500">
                {validated.valid.length} valid · {validated.issues.length} issue
                {validated.issues.length === 1 ? "" : "s"}
              </p>
            </div>
            <Button
              onClick={save}
              disabled={isPending || !validated.valid.length}
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Confirm import
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="data-grid min-w-[42rem]">
              <thead>
                <tr>
                  <th>Sl.</th>
                  <th>Roll number</th>
                  <th>Student</th>
                  <th>Batch</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {validated.valid.slice(0, 100).map((student, index) => (
                  <tr key={student.rollNumber}>
                    <td>{student.serialNumber ?? index + 1}</td>
                    <td className="font-mono-data text-xs font-semibold">
                      {student.rollNumber}
                    </td>
                    <td>{student.name}</td>
                    <td>
                      <Select
                        className="min-h-9 w-24"
                        value={student.subBatch ?? ""}
                        onChange={(event) =>
                          setValidated((current) =>
                            current
                              ? {
                                  ...current,
                                  valid: current.valid.map((item) =>
                                    item.rollNumber === student.rollNumber
                                      ? {
                                          ...item,
                                          subBatch: event.target.value as
                                            "A" | "B" | "C" | "D",
                                        }
                                      : item,
                                  ),
                                }
                              : current,
                          )
                        }
                        aria-label={`Batch for ${student.name}`}
                      >
                        <option>A</option>
                        <option>B</option>
                        <option>C</option>
                        <option>D</option>
                      </Select>
                    </td>
                    <td className="text-xs font-semibold text-green-700">
                      Ready
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {validated.issues.length ? (
            <div className="border-t border-amber-200 bg-amber-50 p-4">
              <h3 className="text-sm font-bold text-amber-950">
                Rows requiring attention
              </h3>
              <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs text-amber-900">
                {validated.issues.slice(0, 50).map((issue) => (
                  <li key={`${issue.row}-${issue.code}`}>
                    Row {issue.row}: {issue.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}
      {summary ? (
        <section className="rounded-2xl border border-green-200 bg-green-50 p-5 text-green-950">
          <h2 className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="size-5" />
            Import complete
          </h2>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            {[
              ["Added", summary.added],
              ["Updated", summary.updated],
              ["Skipped", summary.skipped],
              ["Total", summary.total],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-white/70 p-3">
                <p className="font-mono-data text-xl font-bold">{value}</p>
                <p className="text-xs">{label}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
