"use client";
import {
  AlertTriangle,
  Download,
  FileJson,
  Loader2,
  Upload,
} from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { migrateLegacyAction } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
type Group = { id: string; label: string; section: string };
type Assignment = { id: string; label: string; key: string };
export function LegacyMigration({
  groups,
  assignments,
}: {
  groups: Group[];
  assignments: Assignment[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<any>(null);
  const [name, setName] = useState("");
  const [classGroups, setClassGroups] = useState<Record<string, string>>({});
  const [assignmentMap, setAssignmentMap] = useState<Record<string, string>>(
    {},
  );
  const [summary, setSummary] = useState<any>(null);
  const [pending, startTransition] = useTransition();
  const sections = backup
    ? ([
        ...new Set(
          backup.students.map((item: any) => item.section).filter(Boolean),
        ),
      ] as string[])
    : [];
  const assignmentKeys = backup
    ? ([
        ...new Set(
          backup.sessions
            .map((item: any) => `${item.subjectCode}|${item.section}`)
            .filter((item: string) => !item.startsWith("undefined")),
        ),
      ] as string[])
    : [];
  async function read(file: File) {
    try {
      const parsed = JSON.parse(await file.text());
      if (
        !Array.isArray(parsed.students) ||
        !Array.isArray(parsed.sessions) ||
        !Array.isArray(parsed.records)
      )
        throw new Error();
      setBackup(parsed);
      setName(file.name);
      const groupDefaults: Record<string, string> = {};
      [
        ...new Set(
          parsed.students.map((item: any) => item.section).filter(Boolean),
        ),
      ].forEach((section: any) => {
        groupDefaults[section] =
          groups.find((group) => group.section === section)?.id || "";
      });
      const assignmentDefaults: Record<string, string> = {};
      [
        ...new Set(
          parsed.sessions.map(
            (item: any) => `${item.subjectCode}|${item.section}`,
          ),
        ),
      ].forEach((key: any) => {
        assignmentDefaults[key] =
          assignments.find((assignment) => assignment.key === key)?.id || "";
      });
      setClassGroups(groupDefaults);
      setAssignmentMap(assignmentDefaults);
      setSummary(null);
    } catch {
      toast.error("This is not a valid legacy AKGEC backup.");
    }
  }
  function migrate() {
    if (
      Object.values(classGroups).some((value) => !value) ||
      Object.values(assignmentMap).some((value) => !value)
    )
      return toast.error(
        "Complete every section and assignment mapping first.",
      );
    if (
      !window.confirm(
        `Import ${backup.students.length} students, ${backup.sessions.length} sessions, and ${backup.records.length} attendance records? Existing attendance will be preserved.`,
      )
    )
      return;
    startTransition(async () => {
      const result = await migrateLegacyAction(backup, {
        classGroups,
        assignments: assignmentMap,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSummary(result.summary);
      toast.success("Legacy migration completed");
    });
  }
  function downloadErrors() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(summary?.errors || [], null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "AKGEC_Migration_Errors.json";
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="space-y-4">
      <section className="card-surface p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" />
          <p className="text-sm leading-6 text-slate-600">
            Only upload a backup you are authorized to manage. The file is
            validated and sent only after you review counts and map its legacy
            sections and subjects.
          </p>
        </div>
        <Button className="mt-4" onClick={() => input.current?.click()}>
          <Upload className="size-4" />
          Choose legacy JSON backup
        </Button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void read(file);
            e.target.value = "";
          }}
        />
      </section>
      {backup ? (
        <>
          <section className="card-surface p-5">
            <div className="flex items-center gap-3">
              <FileJson className="size-6 text-blue-700" />
              <div>
                <h2 className="font-bold">{name}</h2>
                <p className="text-xs text-slate-500">
                  Validated legacy structure
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2 text-center">
              {[
                ["Students", backup.students.length],
                ["Sessions", backup.sessions.length],
                ["Records", backup.records.length],
                ["Follow-ups", backup.followups?.length || 0],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3">
                  <p className="font-mono-data text-xl font-bold">{value}</p>
                  <p className="text-xs text-slate-500">{label}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="card-surface p-5">
            <h2 className="font-bold text-[#102a4c]">Map legacy sections</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {sections.map((section) => (
                <label key={section} className="text-sm font-semibold">
                  {section}
                  <Select
                    className="mt-1"
                    value={classGroups[section] || ""}
                    onChange={(e) =>
                      setClassGroups((current) => ({
                        ...current,
                        [section]: e.target.value,
                      }))
                    }
                  >
                    <option value="">Select class group</option>
                    {groups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.label}
                      </option>
                    ))}
                  </Select>
                </label>
              ))}
            </div>
            <h2 className="mt-6 font-bold text-[#102a4c]">
              Map legacy subject + section
            </h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {assignmentKeys.map((key) => (
                <label key={key} className="text-sm font-semibold">
                  {key.replace("|", " · ")}
                  <Select
                    className="mt-1"
                    value={assignmentMap[key] || ""}
                    onChange={(e) =>
                      setAssignmentMap((current) => ({
                        ...current,
                        [key]: e.target.value,
                      }))
                    }
                  >
                    <option value="">Select faculty assignment</option>
                    {assignments.map((assignment) => (
                      <option key={assignment.id} value={assignment.id}>
                        {assignment.label}
                      </option>
                    ))}
                  </Select>
                </label>
              ))}
            </div>
            <Button className="mt-6" onClick={migrate} disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              Confirm secure migration
            </Button>
          </section>
        </>
      ) : null}
      {summary ? (
        <section className="rounded-2xl border border-green-200 bg-green-50 p-5">
          <h2 className="font-bold text-green-950">Migration completed</h2>
          <p className="mt-2 text-sm text-green-900">
            Imported {summary.students} students, {summary.sessions} sessions,{" "}
            {summary.records} records, and {summary.followups} follow-ups.{" "}
            {summary.errors?.length || 0} item(s) could not be mapped.
          </p>
          {summary.errors?.length ? (
            <Button
              variant="secondary"
              className="mt-4"
              onClick={downloadErrors}
            >
              <Download className="size-4" />
              Download error report
            </Button>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
