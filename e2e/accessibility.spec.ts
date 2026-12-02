import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { createProject, newOwner } from "./helpers";

// Automated accessibility checks (PRD §11.6) with axe-core, against WCAG 2.1
// A/AA rules. Automation finds roughly a third of real problems (contrast,
// missing labels, bad ARIA, landmarks); keyboard and screen-reader behaviour
// are covered by the journey test and manual review.

async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.impact} · ${v.id}: ${v.help} (${v.nodes.length}×) e.g. ${v.nodes[0]?.target.join(" ")}`,
  );
  expect.soft(summary, `${label} has accessibility violations`).toEqual([]);
}

test("public pages", async ({ page }) => {
  for (const path of ["/login", "/signup", "/forgot-password"]) {
    await page.goto(path);
    await expectNoViolations(page, path);
  }
});

// One test per colour scheme: each scans every app page with real data in it.
for (const scheme of ["light", "dark"] as const) {
  test(`app pages, with data, ${scheme} theme`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme: scheme });
    await newOwner(page, "Alan Turing");
    await createProject(page, "Accessibility audit");
    await page.getByRole("button", { name: "Add task" }).click();
    await page.getByRole("dialog").getByLabel("Title").fill("Check colour contrast");
    await page.getByRole("dialog").getByRole("button", { name: "Create task" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    const projectPath = new URL(page.url()).pathname;
    const taskPath = await page.getByRole("link", { name: "Check colour contrast" }).getAttribute("href");

    const pages = [
      "/dashboard",
      "/projects",
      "/projects?view=list",
      projectPath,
      "/tasks",
      "/tasks?view=board",
      taskPath!,
      "/my-tasks",
      "/team",
      "/notifications",
      "/settings",
    ];

    // Soft assertions: one run reports every page with problems, not just the first.
    for (const path of pages) {
      await page.goto(path);
      // Wait for streamed content (the Suspense boundaries) to arrive.
      await expect(page.locator("main [role=status][aria-label^=Loading]")).toHaveCount(0);
      await expectNoViolations(page, `${path} (${scheme})`);
    }
  });
}

test("dialogs", async ({ page }) => {
  await newOwner(page, "Barbara Liskov");
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoViolations(page, "New project dialog");
});
