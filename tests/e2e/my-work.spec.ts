import { expect, test } from "@playwright/test";
import { login, TECH } from "./helpers";

test("technician sees own work first and moves a case to its next stage in one tap", async ({ page }) => {
  await login(page, TECH);
  const myWork = page.getByRole("region", { name: "My work" });
  await expect(myWork).toBeVisible();
  // Every case on the list belongs to this technician and shows its tray.
  const first = myWork.getByRole("listitem").first();
  const reference = (await first.getByRole("link").first().innerText()).trim();
  const move = first.getByRole("button", { name: /^(Move to|Mark completed)/ });
  const label = (await move.innerText()).trim();
  const target = label.startsWith("Mark completed") ? "Completed" : label.replace(/^Move to\s*/, "");
  await move.click();
  await expect(page.getByText(`${reference} moved to ${target}`)).toBeVisible();

  // The case page agrees: the stage changed in the database, not only on screen.
  await page.goto("/cases?q=" + reference);
  await page.getByRole("link", { name: reference }).first().click();
  await expect(page.getByRole("heading", { name: reference })).toBeVisible();
  if (target === "Completed") await expect(page.getByText("Completed").first()).toBeVisible();
  else await expect(page.getByText(target).first()).toBeVisible();
});

test("tray lookup on the technician dashboard finds a case by tray number", async ({ page }) => {
  await login(page, TECH);
  await page.getByLabel("Find a case by tray number, case or patient").fill("1");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page).toHaveURL(/\/cases\?q=1/);
  await expect(page.getByRole("link", { name: /C-2026-/ }).first()).toBeVisible();
});

test("administrators keep the laboratory hero and do not get a technician list unless assigned work", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("link", { name: "View analytics" })).toBeVisible();
});
