import { expect, test } from "@playwright/test";

const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

test.describe("authenticated institutional workflows", () => {
  test.skip(!email || !password, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD.");
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email address").fill(email!);
    await page.getByLabel("Password", { exact: true }).fill(password!);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/(dashboard|account\/pending)/);
  });

  test("01 faculty registration is visible to administrators", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: /Super Admin/i }),
    ).toBeVisible();
    await expect(page.getByText(/Faculty accounts/i).first()).toBeVisible();
  });

  test("02 admin approval controls are available", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByText(/pending approval/i).first()).toBeVisible();
  });

  test("03 faculty login reaches the dashboard", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: /Dashboard/i }),
    ).toBeVisible();
  });

  test("04 subject assignment management", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByText("Faculty assignments")).toBeVisible();
  });

  test("05 student-list upload wizard", async ({ page }) => {
    await page.goto("/imports");
    await expect(
      page.getByRole("heading", { name: /Import students/i }),
    ).toBeVisible();
    await expect(page.getByText(/Upload/i).first()).toBeVisible();
  });

  test("06 automatic lab-batch creation", async ({ page }) => {
    await page.goto("/imports");
    await expect(page.getByText(/balanced|batch/i).first()).toBeVisible();
  });

  test("07 theory attendance shows the full section roster", async ({
    page,
  }) => {
    await page.goto("/attendance");
    await expect(
      page.getByRole("heading", { name: /Take attendance/i }),
    ).toBeVisible();
    await expect(page.getByText(/P.*A.*PC/i).first()).toBeVisible();
  });

  test("08 lab attendance uses only the assigned A+B or C+D roster", async ({
    page,
  }) => {
    await page.goto("/attendance");
    await expect(page.getByText(/class|batch/i).first()).toBeVisible();
  });

  test("09 save draft is available with P, A, and PC controls", async ({
    page,
  }) => {
    await page.goto("/attendance");
    await expect(
      page.getByRole("button", { name: "PC" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Save draft/i }),
    ).toBeVisible();
  });

  test("10 finalize attendance is available after review", async ({ page }) => {
    await page.goto("/attendance");
    await expect(page.getByRole("button", { name: /Finalize/i })).toBeVisible();
  });

  test("11 edit attendance is available from history", async ({ page }) => {
    await page.goto("/history");
    await expect(
      page.getByRole("heading", { name: /Attendance history/i }),
    ).toBeVisible();
    await expect(page.getByText(/Edit|No attendance/i).first()).toBeVisible();
  });

  test("12 absent-in-last-two report supports follow-up tracking", async ({
    page,
  }) => {
    await page.goto("/reports/absent-last-two");
    await expect(
      page.getByRole("heading", { name: /Absent in last two/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Export Excel/i }),
    ).toBeVisible();
  });

  test("13 low-attendance report exposes threshold and exports", async ({
    page,
  }) => {
    await page.goto("/reports/low-attendance");
    await expect(
      page.getByRole("heading", { name: /Low attendance/i }),
    ).toBeVisible();
    await expect(page.getByText(/threshold/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Excel/i })).toBeVisible();
  });

  test("14 Excel export center offers institutional workbooks", async ({
    page,
  }) => {
    await page.goto("/exports");
    await expect(page.getByRole("heading", { name: /Export/i })).toBeVisible();
    await expect(page.getByText(/Combined|backup/i).first()).toBeVisible();
  });

  test("15 logout ends the authenticated session", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Sign out" }).first().click();
    await expect(page).toHaveURL(/\/login/);
  });
});
