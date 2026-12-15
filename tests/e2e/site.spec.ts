import { expect, test, type Page } from "@playwright/test";
import { ADMIN, login } from "./helpers";

// The public website (src/app/(site)) — and proof that it leaves the application as it was.

const PAGES = [
  { path: "/", h1: "Your dental laboratory, perfectly organized." },
  { path: "/features", h1: "Everything a dental laboratory tracks, in one place." },
  { path: "/how-it-works", h1: "How Dentrack works with your trays." },
  { path: "/for-laboratories", h1: "Run the laboratory, not the paperwork." },
  { path: "/for-technicians", h1: "Less searching, more making." },
  { path: "/about", h1: "Software that respects how a laboratory works." },
  { path: "/contact", h1: /Talk to us\.|Start with Dentrack\./ },
];

async function noProblems(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && !/accounts\.google|ERR_TUNNEL|net::/.test(m.text()) && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

for (const vp of [{ name: "desktop", width: 1440, height: 900 }, { name: "phone", width: 390, height: 844 }]) {
  test(`every public page works signed out (${vp.name})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const errors = await noProblems(page);
    for (const p of PAGES) {
      const res = await page.goto(p.path);
      expect(res?.status(), p.path).toBe(200);
      await expect(page).toHaveURL(new RegExp(`${p.path === "/" ? "/$" : p.path}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.h1);
      // images have loaded and the page doesn't scroll sideways
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
      await page.waitForLoadState("networkidle");
      const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
      expect(broken, `${p.path}: broken images`).toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${p.path}: horizontal overflow`).toBeLessThanOrEqual(0);
      await expect(page.locator("meta[name=description]")).toHaveAttribute("content", /.{40,}/);
    }
    expect(errors).toEqual([]);
  });
}

test("the calls to action lead to the existing sign-up and sign-in pages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Explore Dentrack" }).first().click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Log in" }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  // the logo on the sign-in page leads back to the website
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("link", { name: "DENTRACK" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("navigation works on desktop and in the phone menu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "How it works" }).click();
  await expect(page).toHaveURL(/\/how-it-works$/);
  await expect(page.getByRole("banner").getByRole("link", { name: "How it works" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("contentinfo").getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator("#site-menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#site-menu")).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.locator("#site-menu").getByRole("link", { name: "For technicians" }).click();
  await expect(page).toHaveURL(/\/for-technicians$/);
  await expect(page.locator("#site-menu")).toBeHidden();
});

test("the website switches language instantly with the existing switch, screenshots included", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("radio", { name: "Shqip" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Laboratori juaj dentar, në rregull të përsosur.", { timeout: 1000 });
  await expect(page.locator('img[src*="dashboard-sq"]').first()).toBeAttached();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Laboratori juaj dentar, në rregull të përsosur.");
  await page.getByRole("contentinfo").getByRole("radio", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your dental laboratory, perfectly organized.", { timeout: 1000 });
});

test("the application is unchanged: still protected, and signed-in people go straight to it", async ({ page, request }) => {
  for (const p of ["/dashboard", "/trays", "/cases", "/cases/new", "/clinics", "/patients", "/finance", "/analytics", "/settings", "/team", "/archive", "/onboarding"]) {
    const r = await request.get(p, { maxRedirects: 0 });
    expect(r.status(), p).toBe(307);
    expect(r.headers()["location"], p).toContain(`/login?next=${encodeURIComponent(p)}`);
  }
  // look-alike addresses don't open anything
  const origin = new URL(page.url() === "about:blank" ? (process.env.E2E_BASE_URL ?? "http://localhost:3000") : page.url()).origin;
  for (const p of ["//dashboard", "/features/../dashboard", "/about/x"]) {
    const r = await request.get(origin + p, { maxRedirects: 0 });
    expect([307, 308, 404], p).toContain(r.status());
  }

  await login(page, ADMIN);
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Dana/);
  await page.goto("/features");
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByRole("banner").getByRole("link", { name: "Open Dentrack" })).toBeVisible();
});

test("search engines may index the website but not the application", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /");
  expect(robots).toContain("Allow: /features");
  expect(robots).toContain("Sitemap:");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const p of ["/features", "/how-it-works", "/for-laboratories", "/for-technicians", "/about", "/contact"]) expect(sitemap).toContain(p);
  expect(sitemap).not.toContain("/dashboard");
});
