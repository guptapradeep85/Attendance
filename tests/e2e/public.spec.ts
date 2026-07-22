import { expect, test } from "@playwright/test";

test("public landing page is responsive and exposes clear faculty entry points", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Attendance that is ready before the next class begins.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Create account" }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toHaveCSS("overflow-x", "scroll");
});

test("sign-up form enforces faculty identity, strong password, and privacy consent", async ({
  page,
}) => {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("A");
  await page.getByLabel("Mobile phone").fill("invalid");
  await page.getByLabel("Email address").fill("invalid");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Confirm password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your full name")).toBeVisible();
  await expect(page.getByText("Enter a valid official email")).toBeVisible();
  await expect(
    page.getByText("Please acknowledge the privacy notice"),
  ).toBeVisible();
  await expect(page.getByText("Use at least 12 characters")).toBeVisible();
});

test("login and password recovery routes are linked", async ({ page }) => {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Faculty sign in" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/, { timeout: 30_000 });
  await expect(
    page.getByRole("heading", { name: "Reset your password" }),
  ).toBeVisible({
    timeout: 30_000,
  });
});
