"use client";

import { Download, FileSpreadsheet, Printer, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
export type LowRow = {
  rollNumber: string;
  studentName: string;
  yearLevel: string;
  group: string;
  subjectCode: string;
  subjectName: string;
  conducted: number;
  P: number;
  PC: number;
  A: number;
  percentage: number;
};
export function LowAttendanceReport({ rows }: { rows: LowRow[] }) {
  const [threshold, setThreshold] = useState(75);
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [group, setGroup] = useState("");
  const filtered = useMemo(
    () =>
      rows
        .filter(
          (row) =>
            row.conducted > 0 &&
            row.percentage < threshold &&
            (!search ||
              `${row.rollNumber} ${row.studentName}`
                .toLowerCase()
                .includes(search.toLowerCase())) &&
            (!subject || row.subjectCode === subject) &&
            (!group || row.group === group),
        )
        .sort((a, b) => a.percentage - b.percentage),
    [rows, threshold, search, subject, group],
  );
  const subjects = [...new Set(rows.map((row) => row.subjectCode))];
  const groups = [...new Set(rows.map((row) => row.group))];
  function csv() {
    const lines = [
      [
        "Roll Number",
        "Student Name",
        "Year",
        "Class Group",
        "Subject Code",
        "Subject Name",
        "Conducted",
        "P",
        "PC",
        "Present",
        "A",
        "Attendance %",
        "Shortage %",
      ],
      ...filtered.map((row) => [
        row.rollNumber,
        row.studentName,
        row.yearLevel,
        row.group,
        row.subjectCode,
        row.subjectName,
        row.conducted,
        row.P,
        row.PC,
        row.P + row.PC,
        row.A,
        row.percentage.toFixed(2),
        (threshold - row.percentage).toFixed(2),
      ]),
    ]
      .map((line) =>
        line
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([lines], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `AKGEC_Low_Attendance_below_${threshold}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="card-surface overflow-hidden">
      <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-[12rem_1fr_12rem_12rem_auto]">
        <label className="text-xs font-bold text-slate-700">
          Threshold %
          <Input
            type="number"
            min="1"
            max="100"
            className="mt-1"
            value={threshold}
            onChange={(e) =>
              setThreshold(Math.min(100, Math.max(1, Number(e.target.value))))
            }
          />
        </label>
        <label className="relative self-end">
          <Search className="absolute top-3.5 left-3 size-4 text-slate-400" />
          <Input
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or roll"
          />
        </label>
        <Select
          className="self-end"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          aria-label="Subject"
        >
          <option value="">All subjects</option>
          {subjects.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
        <Select
          className="self-end"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
          aria-label="Class group"
        >
          <option value="">All classes</option>
          {groups.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
        <div className="flex self-end">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="size-4" />
            Print
          </Button>
          <Button variant="ghost" onClick={csv}>
            <Download className="size-4" />
            CSV
          </Button>
          <a
            href={`/api/exports/low-attendance?threshold=${threshold}`}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white"
          >
            <FileSpreadsheet className="size-4" />
            Excel
          </a>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="data-grid min-w-[70rem]">
          <thead>
            <tr>
              <th>Roll number</th>
              <th>Student</th>
              <th>Year</th>
              <th>Class</th>
              <th>Subject</th>
              <th>Conducted</th>
              <th>P</th>
              <th>PC</th>
              <th>Present</th>
              <th>A</th>
              <th>Attendance</th>
              <th>Shortage</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={`${row.rollNumber}-${row.subjectCode}-${row.group}`}>
                <td className="font-mono-data text-xs font-semibold">
                  {row.rollNumber}
                </td>
                <td>{row.studentName}</td>
                <td>{row.yearLevel}</td>
                <td>{row.group}</td>
                <td>
                  <p className="font-semibold">{row.subjectName}</p>
                  <p className="text-xs text-slate-500">{row.subjectCode}</p>
                </td>
                <td>{row.conducted}</td>
                <td className="text-green-700">{row.P}</td>
                <td className="text-amber-700">{row.PC}</td>
                <td>{row.P + row.PC}</td>
                <td className="text-red-700">{row.A}</td>
                <td className="font-mono-data font-bold text-red-700">
                  {row.percentage.toFixed(1)}%
                </td>
                <td className="font-mono-data font-bold text-amber-800">
                  {(threshold - row.percentage).toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length ? (
        <div className="p-10 text-center text-sm text-green-800">
          No students are below {threshold}% for the selected filters.
        </div>
      ) : null}
      <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
        {filtered.length} student-subject record
        {filtered.length === 1 ? "" : "s"}
      </div>
    </section>
  );
}
