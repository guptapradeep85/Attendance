"use client";

import { useState, useTransition } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { updateFollowupAction } from "@/app/(app)/reports/followup-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FOLLOWUP_STATUSES } from "@/lib/constants";
import { formatIndiaDate } from "@/lib/constants";

export type AbsentRow = {
  studentId: string;
  assignmentId: string;
  rollNumber: string;
  studentName: string;
  group: string;
  subjectName: string;
  subjectCode: string;
  firstDate: string;
  secondDate: string;
  percentage: number;
  consecutive: number;
  followupStatus?: string;
  remarks?: string;
};

function FollowupRow({ row }: { row: AbsentRow }) {
  const [status, setStatus] = useState(row.followupStatus || "Pending");
  const [remarks, setRemarks] = useState(row.remarks || "");
  const [isPending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const result = await updateFollowupAction({
        studentId: row.studentId,
        assignmentId: row.assignmentId,
        status,
        remarks,
      });
      if (result.ok) {
        toast.success("Follow-up updated");
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <tr>
      <td className="font-mono-data text-xs font-semibold">{row.rollNumber}</td>
      <td>{row.studentName}</td>
      <td>{row.group}</td>
      <td>
        <p className="font-semibold">{row.subjectName}</p>
        <p className="text-xs text-slate-500">{row.subjectCode}</p>
      </td>
      <td>{formatIndiaDate(`${row.firstDate}T00:00:00+05:30`)}</td>
      <td>{formatIndiaDate(`${row.secondDate}T00:00:00+05:30`)}</td>
      <td className="font-mono-data font-bold">{row.percentage.toFixed(1)}%</td>
      <td className="font-mono-data font-bold text-red-700">
        {row.consecutive}
      </td>
      <td>
        <Select
          className="min-w-44"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          {FOLLOWUP_STATUSES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
      </td>
      <td>
        <div className="flex min-w-80 gap-2">
          <Input
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Follow-up remarks"
          />
          <Button size="sm" onClick={save} disabled={isPending}>
            <Save className="size-4" />
            Save
          </Button>
        </div>
      </td>
    </tr>
  );
}

export function AbsentLastTwoReport({
  rows,
  insufficientAssignments = [],
}: {
  rows: AbsentRow[];
  insufficientAssignments?: string[];
}) {
  if (!rows.length) {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center text-emerald-900">
          No students were absent in both of the last two finalized classes.
        </div>
        {insufficientAssignments.length ? (
          <p className="text-sm text-slate-500">
            {insufficientAssignments.length} assignment(s) have fewer than two
            finalized classes and were not evaluated.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {insufficientAssignments.length ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {insufficientAssignments.length} assignment(s) have fewer than two
          finalized classes and were not evaluated.
        </p>
      ) : null}
      <div className="table-shell overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Roll number</th>
              <th>Student</th>
              <th>Class / batch</th>
              <th>Subject</th>
              <th>First class</th>
              <th>Second class</th>
              <th>Attendance</th>
              <th>Consecutive</th>
              <th>Follow-up</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <FollowupRow
                key={`${row.assignmentId}:${row.studentId}`}
                row={row}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
