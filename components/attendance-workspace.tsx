"use client";

import {
  AlertCircle,
  Check,
  ChevronDown,
  ClipboardCopy,
  Eraser,
  Loader2,
  Search,
  Save,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveAttendanceAction } from "@/app/(app)/attendance/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { summarizeAttendance } from "@/lib/attendance";
import { todayInIndia, type AttendanceStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export type AssignmentOption = {
  id: string;
  subjectCode: string;
  subjectName: string;
  subjectType: string;
  classGroupId: string;
  yearLevel: string;
  semester: string;
  sectionName: string;
  displayGroup: string;
  groupType: "theory" | "lab";
};

export type RosterStudent = {
  enrollmentId: string;
  studentId: string;
  rollNumber: string;
  name: string;
  serialNumber: number | null;
  subBatch: "A" | "B" | "C" | "D" | null;
};

type ExistingSession = {
  id: string;
  facultyAssignmentId: string;
  attendanceDate: string;
  period: string;
  lectureNumber: string;
  startTime: string;
  endTime: string;
  topic: string;
  status: "draft" | "final";
  records: Array<{
    enrollmentId: string;
    status: AttendanceStatus;
    remarks: string;
  }>;
};

export function AttendanceWorkspace({
  assignments,
  rosters,
  sessions,
}: {
  assignments: AssignmentOption[];
  rosters: Record<string, RosterStudent[]>;
  sessions: ExistingSession[];
}) {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("session") || searchParams.get("copy");
  const requestedSession = sessions.find(
    (session) => session.id === requestedId,
  );
  const copyMode = searchParams.has("copy");
  const [assignmentId, setAssignmentId] = useState(
    searchParams.get("assignment") ||
      requestedSession?.facultyAssignmentId ||
      assignments[0]?.id ||
      "",
  );
  const [date, setDate] = useState(
    copyMode
      ? todayInIndia()
      : searchParams.get("date") ||
          requestedSession?.attendanceDate ||
          todayInIndia(),
  );
  const [period, setPeriod] = useState(
    copyMode
      ? ""
      : searchParams.get("period") || requestedSession?.period || "",
  );
  const [lectureNumber, setLectureNumber] = useState(
    requestedSession?.lectureNumber || "",
  );
  const [startTime, setStartTime] = useState(requestedSession?.startTime || "");
  const [endTime, setEndTime] = useState(requestedSession?.endTime || "");
  const [topic, setTopic] = useState(requestedSession?.topic || "");
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>(() =>
    Object.fromEntries(
      (requestedSession?.records || []).map((record) => [
        record.enrollmentId,
        record.status,
      ]),
    ),
  );
  const [remarks, setRemarks] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (requestedSession?.records || []).map((record) => [
        record.enrollmentId,
        record.remarks,
      ]),
    ),
  );
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<AttendanceStatus | "unmarked" | "all">(
    "all",
  );
  const [dirty, setDirty] = useState(copyMode);
  const [editingId, setEditingId] = useState<string | undefined>(
    copyMode ? undefined : requestedSession?.id,
  );
  const [isPending, startTransition] = useTransition();

  const assignment = assignments.find((item) => item.id === assignmentId);
  const students = useMemo(
    () => (assignment ? (rosters[assignment.classGroupId] ?? []) : []),
    [assignment, rosters],
  );
  const summary = summarizeAttendance(
    students.map((student) => marks[student.enrollmentId]),
  );
  const matchingSession = sessions.find(
    (session) =>
      session.facultyAssignmentId === assignmentId &&
      session.attendanceDate === date &&
      session.period === period.trim(),
  );

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      const status = marks[student.enrollmentId];
      const statusMatch =
        filter === "all" ||
        (filter === "unmarked" ? !status : status === filter);
      const queryMatch =
        !query ||
        student.name.toLowerCase().includes(query) ||
        student.rollNumber.toLowerCase().includes(query);
      return statusMatch && queryMatch;
    });
  }, [students, search, filter, marks]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!matchingSession || dirty) return;
    setEditingId(matchingSession.id);
    setLectureNumber(matchingSession.lectureNumber);
    setStartTime(matchingSession.startTime);
    setEndTime(matchingSession.endTime);
    setTopic(matchingSession.topic);
    setMarks(
      Object.fromEntries(
        matchingSession.records.map((record) => [
          record.enrollmentId,
          record.status,
        ]),
      ),
    );
    setRemarks(
      Object.fromEntries(
        matchingSession.records.map((record) => [
          record.enrollmentId,
          record.remarks,
        ]),
      ),
    );
  }, [matchingSession, dirty]);

  function resetForSelection(nextAssignment = assignmentId) {
    setAssignmentId(nextAssignment);
    setMarks({});
    setRemarks({});
    setDirty(false);
    setEditingId(undefined);
  }

  function setStatus(enrollmentId: string, status: AttendanceStatus) {
    setMarks((current) => ({ ...current, [enrollmentId]: status }));
    setDirty(true);
  }

  function markAll(status: AttendanceStatus) {
    setMarks((current) => ({
      ...current,
      ...Object.fromEntries(
        students.map((student) => [student.enrollmentId, status]),
      ),
    }));
    setDirty(true);
    toast.success(`Marked all ${status}`);
  }

  function copyPrevious() {
    const previous = sessions
      .filter(
        (session) =>
          session.facultyAssignmentId === assignmentId &&
          session.status === "final" &&
          session.attendanceDate < date,
      )
      .sort((a, b) => b.attendanceDate.localeCompare(a.attendanceDate))[0];
    if (!previous)
      return toast.error(
        "No previous finalized class is available for this assignment.",
      );
    setMarks(
      Object.fromEntries(
        previous.records.map((record) => [record.enrollmentId, record.status]),
      ),
    );
    setRemarks(
      Object.fromEntries(
        previous.records.map((record) => [record.enrollmentId, record.remarks]),
      ),
    );
    setDirty(true);
    toast.success(`Copied attendance from ${previous.attendanceDate}`);
  }

  function save(status: "draft" | "final") {
    if (!assignment) return;
    if (status === "final" && summary.unmarked > 0)
      return toast.error(
        `${summary.unmarked} student${summary.unmarked === 1 ? " is" : "s are"} still unmarked.`,
      );
    if (
      status === "final" &&
      !window.confirm(
        `Finalize attendance for ${assignment.displayGroup}?\nP: ${summary.P} · PC: ${summary.PC} · A: ${summary.A}`,
      )
    )
      return;
    startTransition(async () => {
      const result = await saveAttendanceAction({
        id: editingId,
        faculty_assignment_id: assignmentId,
        attendance_date: date,
        period,
        lecture_number: lectureNumber,
        start_time: startTime,
        end_time: endTime,
        topic,
        session_status: status,
        records: students.map((student) => ({
          enrollment_id: student.enrollmentId,
          attendance_status: marks[student.enrollmentId] ?? null,
          remarks: remarks[student.enrollmentId] ?? "",
        })),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setEditingId(result.id);
      setDirty(false);
      toast.success(
        status === "final" ? "Attendance finalized" : "Draft saved",
      );
    });
  }

  if (!assignments.length)
    return (
      <div className="card-surface p-8 text-center">
        <AlertCircle className="mx-auto size-8 text-amber-700" />
        <h2 className="mt-3 font-bold text-slate-900">
          No teaching assignments
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ask the Super Admin to assign a subject and class group before taking
          attendance.
        </p>
      </div>
    );

  return (
    <div className="space-y-4">
      <section className="card-surface p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <label className="text-sm font-semibold text-slate-800 xl:col-span-2">
            <span className="mb-1.5 block">Teaching assignment</span>
            <Select
              value={assignmentId}
              onChange={(event) => resetForSelection(event.target.value)}
            >
              {assignments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.subjectCode} · {item.subjectName} · {item.displayGroup}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-sm font-semibold text-slate-800">
            <span className="mb-1.5 block">Date</span>
            <Input
              type="date"
              max={todayInIndia()}
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setDirty(false);
                setEditingId(undefined);
                setMarks({});
                setRemarks({});
              }}
            />
          </label>
          <label className="text-sm font-semibold text-slate-800">
            <span className="mb-1.5 block">Period</span>
            <Input
              value={period}
              onChange={(event) => {
                setPeriod(event.target.value);
                setDirty(true);
              }}
              placeholder="e.g. P3"
            />
          </label>
          <label className="text-sm font-semibold text-slate-800">
            <span className="mb-1.5 block">Lecture no.</span>
            <Input
              value={lectureNumber}
              onChange={(event) => {
                setLectureNumber(event.target.value);
                setDirty(true);
              }}
              placeholder="Optional"
            />
          </label>
        </div>
        <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-slate-800">
            Class details <ChevronDown className="size-4" />
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="text-xs font-bold text-slate-700">
              Start time
              <Input
                type="time"
                className="mt-1"
                value={startTime}
                onChange={(event) => {
                  setStartTime(event.target.value);
                  setDirty(true);
                }}
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              End time
              <Input
                type="time"
                className="mt-1"
                value={endTime}
                onChange={(event) => {
                  setEndTime(event.target.value);
                  setDirty(true);
                }}
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              Class topic
              <Input
                className="mt-1"
                value={topic}
                onChange={(event) => {
                  setTopic(event.target.value);
                  setDirty(true);
                }}
                placeholder="Optional topic"
              />
            </label>
          </div>
        </details>
      </section>

      <section className="sticky top-16 z-30 rounded-xl bg-[#102a4c] p-3 text-white shadow-lg shadow-slate-950/10 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-4 sm:gap-7">
            {[
              ["P", summary.P, "text-green-300"],
              ["PC", summary.PC, "text-amber-300"],
              ["A", summary.A, "text-red-300"],
              ["Open", summary.unmarked, "text-slate-300"],
            ].map(([label, value, color]) => (
              <div key={label} className="text-center">
                <p className={cn("font-mono-data text-lg font-bold", color)}>
                  {value}
                </p>
                <p className="text-[.65rem] text-slate-400">{label}</p>
              </div>
            ))}
          </div>
          <div className="text-right">
            <p className="font-mono-data text-xl font-bold">
              {summary.percentage.toFixed(1)}%
            </p>
            <p className="text-[.65rem] text-slate-400">P + PC / marked</p>
          </div>
        </div>
      </section>

      <section className="card-surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => markAll("P")}>
              All P
            </Button>
            <Button size="sm" variant="secondary" onClick={() => markAll("A")}>
              All A
            </Button>
            <Button size="sm" variant="secondary" onClick={() => markAll("PC")}>
              All PC
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setMarks({});
                setDirty(true);
              }}
            >
              <Eraser className="size-3.5" />
              Clear
            </Button>
            <Button size="sm" variant="ghost" onClick={copyPrevious}>
              <ClipboardCopy className="size-3.5" />
              Copy previous
            </Button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <span className="sr-only">Search students</span>
              <Search className="absolute top-3 left-3 size-4 text-slate-400" />
              <Input
                className="pl-9 sm:w-64"
                placeholder="Search name or roll"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <Select
              className="sm:w-36"
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as typeof filter)
              }
              aria-label="Filter attendance status"
            >
              <option value="all">All students</option>
              <option value="P">Present</option>
              <option value="A">Absent</option>
              <option value="PC">In college</option>
              <option value="unmarked">Unmarked</option>
            </Select>
          </div>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="data-grid min-w-[54rem]">
            <thead>
              <tr>
                <th className="w-16">Sl.</th>
                <th>Roll number</th>
                <th>Student</th>
                <th>Batch</th>
                <th className="text-center">Attendance status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {visibleStudents.map((student, index) => (
                <tr key={student.enrollmentId}>
                  <td className="font-mono-data text-xs text-slate-500">
                    {student.serialNumber ?? index + 1}
                  </td>
                  <td className="font-mono-data text-xs font-semibold">
                    {student.rollNumber}
                  </td>
                  <td className="font-semibold">{student.name}</td>
                  <td>{student.subBatch ?? "—"}</td>
                  <td>
                    <StatusButtons
                      value={marks[student.enrollmentId]}
                      onChange={(status) =>
                        setStatus(student.enrollmentId, status)
                      }
                      label={student.name}
                    />
                  </td>
                  <td>
                    <Input
                      className="min-h-9 min-w-40"
                      value={remarks[student.enrollmentId] ?? ""}
                      onChange={(event) => {
                        setRemarks((current) => ({
                          ...current,
                          [student.enrollmentId]: event.target.value,
                        }));
                        setDirty(true);
                      }}
                      placeholder="Optional"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-3 p-3 md:hidden">
          {visibleStudents.map((student, index) => (
            <article
              key={student.enrollmentId}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-950">{student.name}</p>
                  <p className="font-mono-data mt-1 text-xs text-slate-500">
                    {student.rollNumber}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-[.65rem] font-bold text-slate-600">
                  {student.subBatch
                    ? `Batch ${student.subBatch}`
                    : `#${student.serialNumber ?? index + 1}`}
                </span>
              </div>
              <div className="mt-3">
                <StatusButtons
                  value={marks[student.enrollmentId]}
                  onChange={(status) => setStatus(student.enrollmentId, status)}
                  label={student.name}
                  mobile
                />
              </div>
              <Input
                className="mt-3"
                value={remarks[student.enrollmentId] ?? ""}
                onChange={(event) => {
                  setRemarks((current) => ({
                    ...current,
                    [student.enrollmentId]: event.target.value,
                  }));
                  setDirty(true);
                }}
                placeholder="Optional remark"
                aria-label={`Remark for ${student.name}`}
              />
            </article>
          ))}
        </div>
        {!visibleStudents.length ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No students match the current search and status filter.
          </div>
        ) : null}
      </section>

      <div className="safe-bottom no-print fixed inset-x-0 bottom-[3.75rem] z-40 border-t border-slate-200 bg-white/95 p-3 shadow-[0_-8px_30px_rgba(15,23,42,.08)] backdrop-blur lg:static lg:flex lg:justify-end lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-2 lg:mx-0 lg:flex">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => save("draft")}
            disabled={isPending || !students.length}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            Save draft
          </Button>
          <Button
            size="lg"
            onClick={() => save("final")}
            disabled={isPending || !students.length}
          >
            <Check className="size-4" />
            Finalize
          </Button>
        </div>
      </div>
    </div>
  );
}

function StatusButtons({
  value,
  onChange,
  label,
  mobile = false,
}: {
  value?: AttendanceStatus;
  onChange: (status: AttendanceStatus) => void;
  label: string;
  mobile?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-3 gap-1.5",
        mobile ? "w-full" : "mx-auto max-w-64",
      )}
      role="group"
      aria-label={`Attendance for ${label}`}
    >
      {(["P", "A", "PC"] as const).map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={value === status}
          onClick={() => onChange(status)}
          className={cn(
            "min-h-11 rounded-lg border text-xs font-bold transition-colors",
            status === "P"
              ? value === status
                ? "border-green-700 bg-green-700 text-white"
                : "border-green-200 bg-green-50 text-green-800"
              : status === "A"
                ? value === status
                  ? "border-red-700 bg-red-700 text-white"
                  : "border-red-200 bg-red-50 text-red-800"
                : value === status
                  ? "border-amber-600 bg-amber-500 text-slate-950"
                  : "border-amber-200 bg-amber-50 text-amber-900",
          )}
        >
          {status === "P"
            ? "P · Present"
            : status === "A"
              ? "A · Absent"
              : "PC · In college"}
        </button>
      ))}
    </div>
  );
}
