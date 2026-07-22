import { describe, expect, it } from "vitest";
import { canPerform } from "@/lib/authorization";

describe("role authorization", () => {
  it("blocks pending and deactivated accounts", () => {
    expect(canPerform("super_admin", "pending", "manage_faculty")).toBe(false);
    expect(canPerform("faculty", "deactivated", "view_assigned_data")).toBe(
      false,
    );
  });

  it("allows an active super admin to perform administrative actions", () => {
    expect(canPerform("super_admin", "active", "manage_faculty")).toBe(true);
    expect(canPerform("super_admin", "active", "view_audit_logs")).toBe(true);
  });

  it("limits faculty mutations to their assigned data", () => {
    expect(canPerform("faculty", "active", "manage_own_attendance", true)).toBe(
      true,
    );
    expect(
      canPerform("faculty", "active", "manage_own_attendance", false),
    ).toBe(false);
    expect(canPerform("faculty", "active", "manage_catalog", true)).toBe(false);
  });
});
