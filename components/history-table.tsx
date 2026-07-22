"use client";

import { Copy, Download, Eye, Pencil, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteAttendanceSessionAction } from "@/app/(app)/history/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatIndiaDate } from "@/lib/constants";

export type HistoryRow = {
  id: string;
  assignmentId: string;
  date: string;
  subjectCode: string;
  subjectName: string;
  group: string;
  period: string;
  faculty: string;
  P: number;
  PC: number;
  A: number;
  total: number;
  percentage: number;
  status: "draft" | "final";
};

export function HistoryTable({ rows }: { rows: HistoryRow[] }) {
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [isPending, startTransition] = useTransition();
  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const q = search.toLowerCase();
        return (
          (!q ||
            `${row.subjectCode} ${row.subjectName} ${row.group} ${row.faculty}`
              .toLowerCase()
              .includes(q)) &&
          (!subject || row.subjectCode === subject) &&
          (!group || row.group === group) &&
          (!status || row.status === status) &&
          (!from || row.date >= from) &&
          (!to || row.date <= to)
        );
      }),
    [rows, search, subject, group, status, from, to],
  );
  const perPage = 20;
  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const visible = filtered.slice((page - 1) * perPage, page * perPage);
  const subjects = [...new Set(rows.map((row) => row.subjectCode))];
  const groups = [...new Set(rows.map((row) => row.group))];
  function remove(row: HistoryRow) {
    if (
      !window.confirm(
        `Delete ${row.subjectCode} attendance for ${row.group} on ${row.date}? This action is audited.`,
      )
    )
      return;
    startTransition(async () => {
      const result = await deleteAttendanceSessionAction(row.id);
      if (result.ok) toast.success("Attendance session deleted");
      else toast.error(result.error);
    });
  }
  return (
    <section className="card-surface overflow-hidden">
      <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <label className="relative lg:col-span-2">
          <span className="sr-only">Search history</span>
          <Search className="absolute top-3.5 left-3 size-4 text-slate-400" />
          <Input
            className="pl-9"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search subject, class, faculty"
          />
        </label>
        <Select
          value={subject}
          onChange={(event) => {
            setSubject(event.target.value);
            setPage(1);
          }}
          aria-label="Subject filter"
        >
          <option value="">All subjects</option>
          {subjects.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
        <Select
          value={group}
          onChange={(event) => {
            setGroup(event.target.value);
            setPage(1);
          }}
          aria-label="Class group filter"
        >
          <option value="">All classes</option>
          {groups.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Session status filter"
        >
          <option value="">Draft & final</option>
          <option value="draft">Draft</option>
          <option value="final">Final</option>
        </Select>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            aria-label="From date"
          />
          <Input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            aria-label="To date"
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="data-grid min-w-[72rem]">
          <thead>
            <tr>
              <th>Date</th>
              <th>Subject</th>
              <th>Class</th>
              <th>Period</th>
              <th>Faculty</th>
              <th>P</th>
              <th>PC</th>
              <th>A</th>
              <th>Total</th>
              <th>%</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id}>
                <td className="font-mono-data text-xs">
                  {formatIndiaDate(`${row.date}T00:00:00+05:30`)}
                </td>
                <td>
                  <p className="font-semibold">{row.subjectName}</p>
                  <p className="text-xs text-slate-500">{row.subjectCode}</p>
                </td>
                <td>{row.group}</td>
                <td>{row.period || "—"}</td>
                <td>{row.faculty}</td>
                <td className="font-mono-data font-bold text-green-700">
                  {row.P}
                </td>
                <td className="font-mono-data font-bold text-amber-700">
                  {row.PC}
                </td>
                <td className="font-mono-data font-bold text-red-700">
                  {row.A}
                </td>
                <td className="font-mono-data">{row.total}</td>
                <td className="font-mono-data font-bold">
                  {row.percentage.toFixed(1)}%
                </td>
                <td>
                  <Badge tone={row.status === "final" ? "green" : "amber"}>
                    {row.status === "final" ? "Final" : "Draft"}
                  </Badge>
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <IconLink href={`/history/${row.id}`} label="View">
                      <Eye />
                    </IconLink>
                    <IconLink
                      href={`/attendance?session=${row.id}`}
                      label="Edit"
                    >
                      <Pencil />
                    </IconLink>
                    <IconLink
                      href={`/attendance?copy=${row.id}`}
                      label="Duplicate"
                    >
                      <Copy />
                    </IconLink>
                    <IconLink
                      href={`/api/exports/session?id=${row.id}`}
                      label="Export"
                    >
                      <Download />
                    </IconLink>
                    <button
                      disabled={isPending}
                      onClick={() => remove(row)}
                      className="flex size-9 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                      aria-label={`Delete ${row.subjectCode} session`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No attendance sessions match these filters.
        </div>
      ) : null}
      <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
        <span className="text-slate-500">
          {filtered.length} session{filtered.length === 1 ? "" : "s"}
        </span>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Previous
          </Button>
          <span className="font-mono-data text-xs">
            {page} / {pages}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={page >= pages}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </section>
  );
}
function IconLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactElement<{ className?: string }>;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-blue-700"
    >
      {children}
    </Link>
  );
}
