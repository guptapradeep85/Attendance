"use client";

import { DatabaseBackup, Download, FileSpreadsheet, Sheet } from "lucide-react";
import { useState } from "react";
import { Select } from "@/components/ui/select";

type Assignment = { id: string; label: string };

export function ExportCenter({ assignments }: { assignments: Assignment[] }) {
  const [assignment, setAssignment] = useState(assignments[0]?.id || "");
  const cards = [
    {
      title: "Date-wise attendance sheet",
      description:
        "One student per row, one class date and period per column, plus formula-driven P, PC, A and percentage totals.",
      icon: Sheet,
      href: `/api/exports/register?assignment=${assignment}`,
    },
    {
      title: "Complete subject register",
      description:
        "Attendance register, student summary, below 75%, absent last two, student master, and follow-up report.",
      icon: FileSpreadsheet,
      href: `/api/exports/register?assignment=${assignment}`,
    },
    {
      title: "Combined workbook",
      description:
        "All authorized assignments in one professionally formatted workbook.",
      icon: Download,
      href: "/api/exports/register",
    },
    {
      title: "Structured JSON backup",
      description:
        "Your authorized cloud data in a versioned JSON structure for recovery or migration.",
      icon: DatabaseBackup,
      href: "/api/backup",
    },
  ];
  const templates = [
    ["Student master", "/api/templates/students?kind=student"],
    ["Section roster", "/api/templates/students?kind=section"],
    ["Lab-batch roster", "/api/templates/students?kind=lab"],
    ["Subject master", "/api/templates/students?kind=subject"],
  ];

  return (
    <div className="space-y-5">
      <section className="card-surface p-5">
        <label className="block max-w-2xl text-sm font-semibold text-slate-800">
          Subject / class assignment
          <Select
            className="mt-1.5"
            value={assignment}
            onChange={(event) => setAssignment(event.target.value)}
          >
            {assignments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
        </label>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        {cards.map(({ title, description, icon: Icon, href }) => (
          <article key={title} className="card-surface p-5">
            <span className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Icon className="size-5" />
            </span>
            <h2 className="mt-4 font-bold text-[#102a4c]">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {description}
            </p>
            <a
              href={href}
              className={`mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white ${href.includes("assignment=") && !assignment ? "pointer-events-none opacity-50" : ""}`}
            >
              <Download className="size-4" />
              Generate download
            </a>
          </article>
        ))}
      </section>
      <section className="card-surface p-5">
        <h2 className="font-bold text-[#102a4c]">Import templates</h2>
        <p className="mt-1 text-sm text-slate-600">
          Download validated, professionally formatted workbooks for each
          supported import.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {templates.map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="size-4" />
              {label}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
