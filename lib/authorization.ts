export type AppRole = "faculty" | "super_admin";
export type AccountStatus = "pending" | "active" | "deactivated";

export type AppAction =
  | "view_assigned_data"
  | "manage_own_attendance"
  | "manage_students"
  | "manage_followups"
  | "manage_faculty"
  | "manage_catalog"
  | "view_audit_logs";

export function canPerform(
  role: AppRole,
  accountStatus: AccountStatus,
  action: AppAction,
  ownsAssignment = false,
) {
  if (accountStatus !== "active") return false;
  if (role === "super_admin") return true;

  if (action === "view_assigned_data") return true;
  if (action === "manage_own_attendance") return ownsAssignment;
  if (action === "manage_students" || action === "manage_followups") {
    return ownsAssignment;
  }
  return false;
}
