# Import formats

## Student/section/lab roster

Accepted files: `.xlsx`, `.xls`, `.csv`. Minimum fields are **Roll Number** and **Student Name**.

Optional fields: Serial Number, University Roll Number, Admission Number, Year, Semester, Branch/Programme, Section, Batch, Admission Type, Email, Phone, and Active Status.

Recognized heading variants include `Roll No.`, `Roll Number`, `University Roll No.`, `Student`, `Student Name`, `Name`, `Sec`, `Section`, `S.No.`, `Mobile`, and `Status`. The wizard allows explicit remapping before validation.

Batch values are blank or exactly A/B/C/D. Phone values contain 10–15 digits with an optional leading `+`. Email values must be valid. Duplicate roll numbers in one file are reported and skipped. Matching uses academic session + roll number.

Workbooks may use section/lab-group sheet names. The wizard exposes available sheets and previews the selected data before saving.

## Subject master

Columns: `Year`, `Sem`, `Sub Code`, `Subject Name`, `Type`. Type must be Theory, Lab, Elective, Audit, Internship, or Project. Exact curriculum duplicates are deduplicated; the database conflict key is year + semester + subject code.

## Re-import behavior

- Updates matching students and adds new students.
- Preserves all attendance and follow-up history.
- Does not deactivate missing students without an explicit action.
- Refuses silent batch changes after attendance exists.
- Records import counts and errors in `imports` and `audit_logs`.

Download student-master, section-roster, lab-batch, and subject-master templates from `/exports`.
