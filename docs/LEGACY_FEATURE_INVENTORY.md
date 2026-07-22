# Legacy feature inventory and cloud mapping

Audit completed from the supplied standalone HTML, source files, `seed-data.js`, and historical attendance workbook before cloud implementation.

## Source data audited

- Standalone application: browser-only React-style component embedded in HTML
- Persistence key: `akgec_attn_v1` in `localStorage`
- Historical seed: 124 students, 5 sessions, and 310 attendance records
- Historical sections: `CS-2` and `CS-3`, Semester VII, academic session 2026-27
- Historical subjects: Cloud Computing (`BCS-071`) and Internship Assessment (`BCS-752`)
- Subject master: 33 source rows, 32 unique rows after removing one exact duplicate for `BCS-301` Data Structure

## Existing feature mapping

| Legacy capability    | Observed behavior                                                                                                     | Cloud implementation target                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Dashboard            | Session counts, average attendance, low-attendance and consecutive-absence indicators, charts, recent sessions        | Role-aware faculty/admin dashboard with server-side aggregates and accessible charts |
| Take attendance      | Date, subject, section, period, lecture, time, topic, search/filter, P/A/PC, remarks, bulk mark, clear, copy previous | Assignment-scoped theory/lab workflow backed by an atomic database function          |
| Draft/final sessions | Draft save, final save confirmation, edit, duplicate, duplicate detection, delete                                     | Authenticated draft/final lifecycle with authorization, timestamps, and audit logs   |
| Attendance history   | Subject/section/date/status filters and session actions                                                               | Paginated, role-scoped history with view/edit/duplicate/export/print/delete          |
| P/A/PC calculations  | P and PC both count as present; PC remains distinct                                                                   | Shared typed calculation library, SQL reports, and tests                             |
| Absent in last two   | Uses the two latest saved sessions and includes only A/A                                                              | Final-session-only query plus follow-up workflow and insufficient-data state         |
| Student reports      | Per-student totals, subject breakdown, history, consecutive absence                                                   | Student profile with session/year/subject/date filters                               |
| Low attendance       | Configurable threshold, shortage, search, print, Excel                                                                | Server-filtered report with Excel and CSV exports                                    |
| Follow-ups           | Per-student status and remarks                                                                                        | Authorized `followups` table with defined workflow statuses and audit trail          |
| Student management   | Add, edit, activate/deactivate, remove, search                                                                        | Soft-deletion-first student/enrollment management; permanent deletion admin-only     |
| Student re-import    | XLS/XLSX, sheet-based sections, roll-number match, add/update/skip                                                    | XLS/XLSX/CSV mapper, preview, validation, batch conflicts, summary, transaction      |
| Excel export         | Date-wise, session-wise, subject register, combined workbook                                                          | Server-generated ExcelJS exports with institutional formatting and report sheets     |
| Backup/restore       | JSON download and whole-browser replacement                                                                           | Scoped JSON backup and validated transaction-based legacy migration                  |
| Audit log            | Timestamped local action entries                                                                                      | Immutable database audit log visible only to super admins                            |
| Responsive UI        | Desktop sidebar, mobile bottom navigation, touch marking                                                              | Mobile-first accessible app shell and card/table switching at narrow widths          |
| Keyboard controls    | Attendance shortcuts and unsaved-change warning                                                                       | Accessible keyboard actions and navigation guards                                    |

## Legacy limitations addressed

- No authentication or faculty isolation
- Browser-local data unavailable across devices
- No database constraints, transactions, or row-level security
- Hardcoded faculty, sections, session, semester, and subjects
- No theory/laboratory roster distinction or A/B/C/D batch model
- Destructive student removal could delete attendance records
- Raw client-side backup restore replaced all data without institutional authorization
- Historical dates used local assumptions instead of an explicit `Asia/Kolkata` display policy
- Embedded student data was unsafe for a public source repository

## Preservation and privacy decision

The exact supplied data-bearing originals remain intact on the implementation workstation but are Git-ignored. The repository retains the source-only application and this feature map. This is required to prevent accidental publication of identifiable student attendance data in a public repository.
