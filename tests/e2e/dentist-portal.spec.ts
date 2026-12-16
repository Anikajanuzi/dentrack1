import { expect, test, type Page } from "@playwright/test";
import { login, uniq } from "./helpers";

const DENTIST = { email: "dentist@demo.dentrack.test", password: "demo-password" };

async function loginDentist(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(DENTIST.email);
  await page.getByLabel("Password", { exact: true }).fill(DENTIST.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/portal/, { timeout: 60_000 });
}

test("connected dentist: request → lab accepts into a tray → question → answer → progress", async ({ browser }) => {
  const patient = `PT-${uniq()}`;
  const dentist = await (await browser.newContext()).newPage();
  const lab = await (await browser.newContext()).newPage();

  // Dentist sends a request.
  await loginDentist(dentist);
  await expect(dentist.getByRole("heading", { name: "Your laboratory work" })).toBeVisible();
  await dentist.getByRole("link", { name: "New request" }).click();
  await dentist.getByLabel("Patient reference").fill(patient);
  await dentist.getByLabel("Type of work").selectOption({ label: "Zirconia crowns" });
  await dentist.getByLabel("Tooth numbers").fill("21");
  await dentist.getByRole("group", { name: "Quick dates" }).getByRole("button").nth(1).click();
  await dentist.getByLabel("Instructions for the laboratory").fill("Shade A2. Please match the neighbouring tooth.");
  await dentist.getByRole("button", { name: "Send request" }).dblclick(); // one request only
  await expect(dentist).toHaveURL(/\/portal\?sent=1/);
  const waiting = dentist.getByRole("region", { name: "Requests waiting for the laboratory" });
  await expect(waiting.getByText(patient)).toHaveCount(1);

  // The laboratory accepts it: the form is pre-filled; the lab chooses the tray.
  await login(lab);
  await lab.getByRole("link", { name: /new requests from dentists are waiting/ }).click();
  const row = lab.getByRole("listitem").filter({ hasText: patient });
  await row.getByRole("link", { name: "Accept" }).click();
  await expect(lab.getByLabel("Patient reference")).toHaveValue(patient);
  await expect(lab.getByLabel("Instructions")).toHaveValue(/Shade A2/);
  await lab.getByRole("group", { name: "Available trays" }).getByRole("button").first().click();
  await lab.getByRole("button", { name: "Create case" }).click();
  await expect(lab).toHaveURL(/\/cases\/[0-9a-f-]{36}/);

  // Lab asks a question in the dentist conversation; internal notes stay internal.
  await lab.getByRole("tab", { name: /Internal notes & files/ }).click();
  await lab.getByLabel("New note").fill("INTERNAL: margin looks thin on 21");
  await lab.getByRole("button", { name: "Add note" }).click();
  await expect(lab.getByText("INTERNAL: margin looks thin on 21")).toBeVisible();
  await lab.getByRole("tab", { name: /Dentist messages/ }).click();
  await expect(lab.getByText("Shade A2. Please match the neighbouring tooth.")).toBeVisible(); // request instructions carried over
  await lab.getByLabel("Message to the dentist").fill("Shoulder or chamfer preparation?");
  await lab.getByText("This is a question that needs an answer").click();
  await lab.getByRole("button", { name: "Send to dentist" }).click();
  await expect(lab.getByText("Waiting for the dentist's answer")).toBeVisible();

  // Dentist sees the question first, answers it; never sees the internal note, tray or price.
  await dentist.goto("/portal");
  const needs = dentist.getByRole("region", { name: "The laboratory needs your answer" });
  await needs.getByText(patient).click();
  await expect(dentist.getByText("Shoulder or chamfer preparation?")).toBeVisible();
  await expect(dentist.getByText("INTERNAL: margin looks thin on 21")).toHaveCount(0);
  await expect(dentist.getByText(/Tray|#0\d\d/)).toHaveCount(0);
  await dentist.getByLabel("Answer the laboratory's question").fill("Chamfer.");
  await dentist.getByRole("button", { name: "Send" }).click();
  await expect(dentist.getByText("Chamfer.")).toBeVisible();

  // Lab sees the answer; moving the case forward shows up for the dentist as "In production".
  await lab.reload();
  await lab.getByRole("tab", { name: /Dentist messages/ }).click();
  await expect(lab.getByText("Chamfer.")).toBeVisible();
  await expect(lab.getByText("Waiting for the dentist's answer")).toHaveCount(0);
  await lab.getByRole("button", { name: /^Move to / }).click();
  await expect(lab.getByText(/ moved to /)).toBeVisible();
  await dentist.goto("/portal");
  await expect(dentist.getByRole("region", { name: "In progress" }).getByRole("link").filter({ hasText: patient })).toContainText("In production");
});

test("a dentist cannot reach laboratory pages or other cases", async ({ page }) => {
  await loginDentist(page);
  for (const path of ["/dashboard", "/finance", "/trays", "/cases"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/portal/);
  }
  const res = await page.goto("/portal/cases/00000000-0000-0000-0000-000000000001");
  expect(res?.status()).toBe(404);
});
