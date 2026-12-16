import { expect, test } from "@playwright/test";
import { login, uniq } from "./helpers";

test("quick case creation: essentials only, due-date and tray shortcuts, all fields still reachable", async ({ page }) => {
  const ref = uniq();
  await login(page);
  await page.goto("/cases/new");

  // Optional fields are folded away but still exist.
  await expect(page.getByLabel("Shade")).toBeHidden();
  await page.getByRole("button", { name: /^More details/ }).click();
  await expect(page.getByLabel("Shade")).toBeVisible();
  await page.getByRole("button", { name: /^More details/ }).click();

  await page.getByLabel("Dental clinic").selectOption({ index: 1 });
  await page.getByLabel("Patient reference").fill(`P-${ref}`);
  await page.getByLabel("Prosthetic category").selectOption({ label: "Zirconia crowns" });
  await page.getByRole("group", { name: "Quick due dates" }).getByRole("button").first().click(); // +3 days
  const trayChip = page.getByRole("group", { name: "Available trays" }).getByRole("button").first();
  const trayName = (await trayChip.getAttribute("aria-label"))!; // "Tray #0xx"
  await trayChip.click();
  await expect(trayChip).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Instructions").fill("Shade A2, light occlusal contacts.");

  const create = page.getByRole("button", { name: "Create case" });
  await create.dblclick(); // double submission must create one case only
  await expect(page).toHaveURL(/\/cases\/[0-9a-f-]{36}/);
  await expect(page.getByRole("button", { name: trayName })).toBeVisible();

  // Exactly one case exists for this patient reference.
  await page.goto(`/cases?q=P-${ref}`);
  await expect(page.locator('a[href^="/cases/"]').filter({ hasText: /C-\d{4}-/ })).toHaveCount(1);

  // Re-entering the same patient, clinic and category warns about a possible duplicate.
  await page.goto("/cases/new");
  await page.getByLabel("Dental clinic").selectOption({ index: 1 });
  await page.getByLabel("Patient reference").fill(`P-${ref}`);
  await page.getByLabel("Prosthetic category").selectOption({ label: "Zirconia crowns" });
  await expect(page.getByText("This patient already has an open case of this type at this clinic:")).toBeVisible();
  // Recently used category is offered as a one-tap choice.
  await expect(page.getByRole("group", { name: "Recently used" }).getByRole("button", { name: "Zirconia crowns" })).toBeVisible();
});

test("a validation error inside a folded section opens it", async ({ page }) => {
  await login(page);
  await page.goto("/cases/new");
  await page.getByRole("button", { name: /^Price/ }).click();
  await page.getByLabel(/Selling price/).fill("12,3,4");
  await page.getByRole("button", { name: /^Price/ }).click(); // fold it again
  await page.getByRole("button", { name: "Create case" }).click();
  await expect(page.getByText("Enter an amount like 120.00")).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Choose a clinic" })).toBeVisible();
});
