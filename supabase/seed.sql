-- Subject master imported from the supplied SUBJECT LIST.xlsx.
-- One exact duplicate (2nd Year / III / BCS-301 / Data Structure / Theory) was removed.
insert into public.subjects (year_level, semester, subject_code, subject_name, subject_type, batch_based)
values
  ('2nd Year', 'III', 'BAS-301', 'Technical Communication', 'Audit', false),
  ('2nd Year', 'III', 'BCC-301', 'Cyber Security', 'Theory', false),
  ('2nd Year', 'III', 'BCC-351', 'Internship Assessment / Mini Project', 'Internship', false),
  ('2nd Year', 'III', 'BCS-301', 'Data Structure', 'Theory', false),
  ('2nd Year', 'III', 'BCS-302', 'Computer Organization & Architecture', 'Theory', false),
  ('2nd Year', 'III', 'BCS-303', 'Discrete Structures & Theory of Logic', 'Theory', false),
  ('2nd Year', 'III', 'BCS-351', 'Data Structures using C Lab', 'Lab', true),
  ('2nd Year', 'III', 'BCS-352', 'Computer Organization & Arch. Lab', 'Lab', true),
  ('2nd Year', 'III', 'BCS-353', 'Web Designing Workshop', 'Lab', true),
  ('2nd Year', 'III', 'TSEP', 'Technical Training', 'Theory', false),
  ('3rd Year', 'V', 'TSEP', 'Technical Training', 'Theory', false),
  ('3rd Year', 'V', 'BAI-501', 'Artificial Intelligence', 'Theory', false),
  ('3rd Year', 'V', 'BAI-551', 'Artificial Intelligence Lab', 'Lab', true),
  ('3rd Year', 'V', 'BCS-052', 'Departmental Elective-I (Data Analytics)', 'Elective', false),
  ('3rd Year', 'V', 'BCS-055', 'Departmental Elective-II (Machine Learning)', 'Elective', false),
  ('3rd Year', 'V', 'BCS-501', 'Database Management System', 'Theory', false),
  ('3rd Year', 'V', 'BCS-502', 'Web Technology', 'Theory', false),
  ('3rd Year', 'V', 'BCS-503', 'Design & Analysis of Algorithm', 'Theory', false),
  ('3rd Year', 'V', 'BCS-551', 'Database Management System Lab', 'Lab', true),
  ('3rd Year', 'V', 'BCS-552', 'Web Technology Lab', 'Lab', true),
  ('3rd Year', 'V', 'BCS-553', 'Design & Analysis of Algorithm Lab', 'Lab', true),
  ('3rd Year', 'V', 'BCS-554', 'Internship Assessment / Mini Project', 'Internship', false),
  ('3rd Year', 'V', 'BML-051', 'Cloud Computing', 'Elective', false),
  ('3rd Year', 'V', 'BNC-501', 'Constitution of India (COI)', 'Audit', false),
  ('4th Year', 'VII', 'BAI-071', 'Blockchain Architecture Design', 'Elective', false),
  ('4th Year', 'VII', 'BAI-701', 'Deep Learning', 'Theory', false),
  ('4th Year', 'VII', 'BAI-751', 'Deep Learning Lab', 'Lab', true),
  ('4th Year', 'VII', 'BCS-071', 'Cloud Computing', 'Elective', false),
  ('4th Year', 'VII', 'BCS-701', 'Artificial Intelligence', 'Theory', false),
  ('4th Year', 'VII', 'BCS-752', 'Internship Assessment', 'Internship', false),
  ('4th Year', 'VII', 'BCS-753', 'Project-II', 'Project', false),
  ('4th Year', 'VII', 'BCS-751', 'Artificial Intelligence Lab', 'Lab', true)
on conflict (year_level, semester, subject_code) do update set
  subject_name = excluded.subject_name,
  subject_type = excluded.subject_type,
  batch_based = excluded.batch_based,
  is_active = true,
  updated_at = timezone('utc', now());

