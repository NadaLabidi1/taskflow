import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Explore the demo" (M13, PRD §20): a guest session and a private copy of
// Pixel Studio, through the real UI. The database side (cleanup, what guests
// may not do) is covered by supabase/tests/database/04_demo.test.sql.

async function startDemo(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Explore the demo" }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
  await expect(page.getByRole("complementary", { name: "Demo workspace" })).toBeVisible();
}

test("each visitor gets their own Pixel Studio to change freely", async ({ browser }) => {
  test.slow();
  const TASK = "Approve campaign budget";
  const first = await (await browser.newContext()).newPage();
  const second = await (await browser.newContext()).newPage();

  // A realistic, populated workspace: the visitor plays Alex, the director.
  await startDemo(first);
  await expect(first.getByRole("heading", { name: /^Good (morning|afternoon|evening), Alex$/ })).toBeVisible();
  await expect(first.getByRole("link", { name: /^Overdue tasks: [1-9]\d*\. Show them$/ })).toBeVisible();

  // They can change anything: here, complete one of their tasks.
  await first.goto("/my-tasks");
  await first.getByLabel(`Status of “${TASK}”`).selectOption("done");
  await expect(first.getByRole("region", { name: "Done" }).getByRole("link", { name: TASK })).toBeVisible();

  // Another visitor's copy is untouched by that.
  await startDemo(second);
  await second.goto("/my-tasks");
  await expect(second.getByRole("region", { name: "To do" }).getByRole("link", { name: TASK })).toBeVisible();

  // What would leave the demo is switched off.
  await second.goto("/team");
  await expect(second.getByText("Invitations are turned off in the demo.")).toBeVisible();
  await expect(second.getByRole("button", { name: "Invite member" })).toHaveCount(0);
});

test("the demo banner is accessible, and leads to a real account", async ({ page }) => {
  await startDemo(page);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);

  await page.getByRole("button", { name: "Create your own workspace" }).click();
  await expect(page).toHaveURL(/\/signup$/);
  // The guest session is over: app pages ask to sign in again.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
});
