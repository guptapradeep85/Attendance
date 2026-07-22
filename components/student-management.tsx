"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  Pencil,
  Plus,
  Search,
  UserRoundCheck,
  UserRoundX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  saveStudentAction,
  setEnrollmentActiveAction,
} from "@/app/(app)/students/actions";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export type StudentRow = {
  studentId: string;
  enrollmentId: string;
  rollNumber: string;
  name: string;
  groupId: string;
  group: string;
  yearLevel: string;
  subBatch?: "A" | "B" | "C" | "D";
  serialNumber?: number;
  admissionType: string;
  email?: string;
  phone?: string;
  active: boolean;
};

type GroupOption = { id: string; label: string };

type StudentDraft = {
  id?: string;
  classGroupId: string;
  rollNumber: string;
  name: string;
  admissionType: string;
  email: string;
  phone: string;
  serialNumber: string;
  subBatch: "" | "A" | "B" | "C" | "D";
};

const emptyDraft: StudentDraft = {
  classGroupId: "",
  rollNumber: "",
  name: "",
  admissionType: "Regular",
  email: "",
  phone: "",
  serialNumber: "",
  subBatch: "",
};

export function StudentManagement({
  rows,
  groups,
}: {
  rows: StudentRow[];
  groups: GroupOption[];
}) {
  const [query, setQuery] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [draft, setDraft] = useState<StudentDraft | null>(null);
  const [isPending, startTransition] = useTransition();
  const years = useMemo(
    () => [...new Set(rows.map((row) => row.yearLevel).filter(Boolean))].sort(),
    [rows],
  );
  const groupNames = useMemo(
    () => [...new Set(rows.map((row) => row.group).filter(Boolean))].sort(),
    [rows],
  );
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (yearFilter && row.yearLevel !== yearFilter) return false;
      if (groupFilter && row.group !== groupFilter) return false;
      if (statusFilter === "active" && !row.active) return false;
      if (statusFilter === "inactive" && row.active) return false;
      return (
        !needle ||
        [row.rollNumber, row.name, row.group, row.subBatch]
          .join(" ")
          .toLowerCase()
          .includes(needle)
      );
    });
  }, [groupFilter, query, rows, statusFilter, yearFilter]);

  function edit(row: StudentRow) {
    setDraft({
      id: row.studentId,
      classGroupId: row.groupId,
      rollNumber: row.rollNumber,
      name: row.name,
      admissionType: row.admissionType,
      email: row.email || "",
      phone: row.phone || "",
      serialNumber: row.serialNumber ? String(row.serialNumber) : "",
      subBatch: row.subBatch || "",
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    startTransition(async () => {
      const result = await saveStudentAction({
        ...draft,
        serialNumber: draft.serialNumber ? Number(draft.serialNumber) : null,
        subBatch: draft.subBatch || null,
      });
      if (result.ok) {
        toast.success(draft.id ? "Student updated" : "Student added");
        setDraft(null);
      } else {
        toast.error(result.error);
      }
    });
  }

  function toggle(row: StudentRow) {
    if (
      row.active &&
      !window.confirm(
        `Deactivate ${row.name} in ${row.group}? Existing attendance will be preserved.`,
      )
    ) {
      return;
    }
    startTransition(async () => {
      const result = await setEnrollmentActiveAction(
        row.enrollmentId,
        !row.active,
      );
      if (result.ok) {
        toast.success(row.active ? "Student deactivated" : "Student activated");
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(18rem,1fr)_11rem_14rem_11rem_auto] lg:items-end">
        <label className="relative block w-full max-w-xl">
          <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-slate-400" />
          <Input
            className="pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search roll number, name, class, or batch"
          />
        </label>
        <Select
          value={yearFilter}
          onChange={(event) => setYearFilter(event.target.value)}
          aria-label="Filter by year"
        >
          <option value="">All years</option>
          {years.map((year) => (
            <option key={year}>{year}</option>
          ))}
        </Select>
        <Select
          value={groupFilter}
          onChange={(event) => setGroupFilter(event.target.value)}
          aria-label="Filter by class or lab group"
        >
          <option value="">All class / lab groups</option>
          {groupNames.map((group) => (
            <option key={group}>{group}</option>
          ))}
        </Select>
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
        <Button
          onClick={() =>
            setDraft({ ...emptyDraft, classGroupId: groups[0]?.id || "" })
          }
        >
          <Plus className="size-4" />
          Add student
        </Button>
      </div>

      {draft ? (
        <form onSubmit={submit} className="card-surface space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#102a4c]">
                {draft.id ? "Edit student" : "Add student"}
              </h2>
              <p className="text-sm text-slate-500">
                Roll numbers must remain unique inside the academic session.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
              <X className="size-4" />
              Close
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="field-label">
              Class group
              <Select
                required
                disabled={Boolean(draft.id)}
                value={draft.classGroupId}
                onChange={(event) =>
                  setDraft({ ...draft, classGroupId: event.target.value })
                }
              >
                <option value="">Select class</option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.label}
                  </option>
                ))}
              </Select>
            </label>
            <label className="field-label">
              Roll number
              <Input
                required
                value={draft.rollNumber}
                onChange={(event) =>
                  setDraft({ ...draft, rollNumber: event.target.value })
                }
              />
            </label>
            <label className="field-label sm:col-span-2">
              Student name
              <Input
                required
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
              />
            </label>
            <label className="field-label">
              Serial number
              <Input
                min="1"
                type="number"
                value={draft.serialNumber}
                onChange={(event) =>
                  setDraft({ ...draft, serialNumber: event.target.value })
                }
              />
            </label>
            <label className="field-label">
              Lab sub-batch
              <Select
                value={draft.subBatch}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    subBatch: event.target.value as StudentDraft["subBatch"],
                  })
                }
              >
                <option value="">None</option>
                {(["A", "B", "C", "D"] as const).map((batch) => (
                  <option key={batch}>{batch}</option>
                ))}
              </Select>
            </label>
            <label className="field-label">
              Admission type
              <Input
                value={draft.admissionType}
                onChange={(event) =>
                  setDraft({ ...draft, admissionType: event.target.value })
                }
              />
            </label>
            <label className="field-label">
              Phone
              <Input
                value={draft.phone}
                onChange={(event) =>
                  setDraft({ ...draft, phone: event.target.value })
                }
              />
            </label>
            <label className="field-label sm:col-span-2">
              Email
              <Input
                type="email"
                value={draft.email}
                onChange={(event) =>
                  setDraft({ ...draft, email: event.target.value })
                }
              />
            </label>
          </div>
          <Button type="submit" disabled={isPending || !draft.classGroupId}>
            {isPending ? "Saving…" : draft.id ? "Save changes" : "Add student"}
          </Button>
        </form>
      ) : null}

      <div className="table-shell overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Roll number</th>
              <th>Student</th>
              <th>Class</th>
              <th>Batch</th>
              <th>Admission</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.enrollmentId}>
                <td className="font-mono-data font-semibold">
                  {row.rollNumber}
                </td>
                <td>{row.name}</td>
                <td>{row.group}</td>
                <td>{row.subBatch || "—"}</td>
                <td>{row.admissionType}</td>
                <td>
                  <Badge tone={row.active ? "green" : "neutral"}>
                    {row.active ? "Active" : "Inactive"}
                  </Badge>
                </td>
                <td>
                  <div className="flex min-w-max flex-wrap gap-2">
                    <Link
                      href={`/students/${row.studentId}`}
                      className={buttonVariants({
                        variant: "secondary",
                        size: "sm",
                      })}
                    >
                      Profile
                    </Link>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => edit(row)}
                    >
                      <Pencil className="size-4" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant={row.active ? "danger" : "secondary"}
                      disabled={isPending}
                      onClick={() => toggle(row)}
                    >
                      {row.active ? (
                        <UserRoundX className="size-4" />
                      ) : (
                        <UserRoundCheck className="size-4" />
                      )}
                      {row.active ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
