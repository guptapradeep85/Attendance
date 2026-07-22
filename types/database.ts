export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type Timestamped = { created_at: string; updated_at: string };

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        Timestamped & {
          id: string;
          auth_user_id: string;
          full_name: string;
          email: string;
          phone: string | null;
          department: string;
          role: "super_admin" | "faculty";
          account_status: "pending" | "active" | "deactivated";
          privacy_acknowledged_at: string | null;
          onboarding_completed_at: string | null;
        }
      >;
      academic_sessions: Table<
        Timestamped & {
          id: string;
          name: string;
          start_date: string;
          end_date: string;
          is_active: boolean;
        }
      >;
      class_groups: Table<
        Timestamped & {
          id: string;
          academic_session_id: string;
          year_level: string;
          semester: string;
          programme: string;
          section_name: string;
          group_type: "theory" | "lab";
          lab_group_name: string | null;
          created_by: string | null;
          is_active: boolean;
        }
      >;
      subjects: Table<
        Timestamped & {
          id: string;
          year_level: string;
          semester: string;
          subject_code: string;
          subject_name: string;
          subject_type:
            "Theory" | "Lab" | "Elective" | "Audit" | "Internship" | "Project";
          batch_based: boolean;
          is_active: boolean;
        }
      >;
      faculty_assignments: Table<{
        id: string;
        faculty_id: string;
        subject_id: string;
        class_group_id: string;
        assigned_by: string | null;
        is_active: boolean;
        created_at: string;
      }>;
      students: Table<
        Timestamped & {
          id: string;
          roll_number: string;
          university_roll_number: string | null;
          admission_number: string | null;
          name: string;
          admission_type: string | null;
          email: string | null;
          phone: string | null;
          active: boolean;
        }
      >;
      enrollments: Table<
        Timestamped & {
          id: string;
          student_id: string;
          class_group_id: string;
          serial_number: number | null;
          sub_batch: "A" | "B" | "C" | "D" | null;
          active: boolean;
          imported_by: string | null;
        }
      >;
      attendance_sessions: Table<
        Timestamped & {
          id: string;
          faculty_assignment_id: string;
          attendance_date: string;
          period: string;
          lecture_number: string | null;
          start_time: string | null;
          end_time: string | null;
          topic: string | null;
          session_status: "draft" | "final";
          created_by: string;
          last_modified_by: string;
        }
      >;
      attendance_records: Table<
        Timestamped & {
          id: string;
          attendance_session_id: string;
          enrollment_id: string;
          attendance_status: "P" | "A" | "PC";
          remarks: string | null;
        }
      >;
      followups: Table<
        Timestamped & {
          id: string;
          student_id: string;
          faculty_assignment_id: string;
          followup_status: string;
          remarks: string | null;
          contacted_at: string | null;
          created_by: string;
        }
      >;
      imports: Table<{
        id: string;
        faculty_id: string;
        file_name: string;
        import_type: string;
        total_rows: number;
        added_rows: number;
        updated_rows: number;
        skipped_rows: number;
        error_details: Json | null;
        created_at: string;
      }>;
      audit_logs: Table<{
        id: string;
        user_id: string | null;
        action: string;
        entity_type: string;
        entity_id: string | null;
        old_values: Json | null;
        new_values: Json | null;
        timestamp: string;
      }>;
      app_settings: Table<
        Timestamped & { key: string; value: Json; updated_by: string | null },
        {
          key: string;
          value: Json;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        }
      >;
    };
    Views: {
      attendance_summary: {
        Row: {
          faculty_assignment_id: string;
          enrollment_id: string;
          student_id: string;
          p_count: number;
          pc_count: number;
          a_count: number;
          conducted: number;
          present_count: number;
          attendance_percentage: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      save_attendance_session: {
        Args: { p_session: Json; p_records: Json };
        Returns: string;
      };
      import_students: {
        Args: {
          p_class_group_id: string;
          p_file_name: string;
          p_students: Json;
        };
        Returns: Json;
      };
      approve_faculty: {
        Args: { p_profile_id: string; p_status: string };
        Returns: undefined;
      };
      delete_attendance_session: {
        Args: { p_session_id: string };
        Returns: undefined;
      };
      update_student_profile: {
        Args: { p_student_id: string; p_values: Json };
        Returns: undefined;
      };
      set_enrollment_active: {
        Args: { p_enrollment_id: string; p_active: boolean };
        Returns: undefined;
      };
      import_legacy_backup: {
        Args: { p_backup: Json; p_mapping: Json };
        Returns: Json;
      };
      create_audit_log: {
        Args: {
          p_action: string;
          p_entity_type: string;
          p_entity_id?: string;
          p_old_values?: Json;
          p_new_values?: Json;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
