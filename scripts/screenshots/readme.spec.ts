import { expect, test, type Page } from "@playwright/test";

// Regenerates docs/screenshots/*.png for the README from a fresh demo.

const OUT = "docs/screenshots";

/** Opens a page and waits until it's complete enough to photograph. */
async function settle(page: Page, path: string) {
  await page.goto(path);
  // Streamed sections finished, fonts loaded, chart animation done.
  await expect(page.locator("main [role=status][aria-label^=Loading]")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  // The demo banner is for visitors; the screenshots show the product itself.
  await page.addStyleTag({ content: 'aside[aria-label="Demo workspace"] { display: none !important; }' });
  await page.waitForTimeout(800);
}

test("README screenshots", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Explore the demo" }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });

  const shots: [name: string, path: string][] = [
    ["dashboard", "/dashboard"],
    ["board", "/tasks?view=board"],
    ["projects", "/projects"],
    ["my-tasks", "/my-tasks"],
    ["team", "/team"],
  ];
  for (const [name, path] of shots) {
    await settle(page, path);
    await page.screenshot({ path: `${OUT}/${name}.png` });
  }

  // One project page: the most complete one.
  const href = await page.goto("/projects").then(() =>
    page.getByRole("link", { name: "Website Redesign" }).first().getAttribute("href"),
  );
  await settle(page, href!);
  await page.screenshot({ path: `${OUT}/project.png` });

  // Dark theme.
  await page.emulateMedia({ colorScheme: "dark" });
  await settle(page, "/dashboard");
  await page.screenshot({ path: `${OUT}/dashboard-dark.png` });

  // Phone: the dashboard, where the layout change is most visible.
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 390, height: 844 });
  await settle(page, "/dashboard");
  await page.screenshot({ path: `${OUT}/mobile-dashboard.png` });
});
