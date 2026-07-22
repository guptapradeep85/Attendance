# Legacy standalone application

This directory preserves the source-only implementation of the original AKGEC Faculty Attendance Manager for feature parity and migration work.

The supplied fully bundled HTML, ZIP archive, `seed-data.js`, and historical attendance workbook contain identifiable student names, roll numbers, and attendance records. Because this repository is public, those exact originals are deliberately retained only in the local `private-originals/` directory and are excluded from Git. They must be handled as institutional records and must not be published.

Included in Git:

- `source/AKGEC Attendance Manager (standalone-src).dc.html`: original source-only application logic and UI
- `source/AKGEC Attendance Manager.dc.html`: source document variant
- `source/support.js`: original standalone runtime support

The cloud application provides an authorized JSON migration workflow so historical data can be imported securely into Supabase without exposing it through source control.

