import { expect, test } from "@playwright/test";

import { createProject, newOwner } from "./helpers";

// PRD §19 "End-to-end tests: critical workflows", in one continuous story:
//   1 sign up · 2 create workspace · 3 create project · 4 create task
//   5 assign task · 6 update status · 7 move through Kanban
//   8 view in My Tasks · 9 complete · 10 dashboard metrics update
test("a new owner goes from sign-up to a completed task", async ({ page }) => {
  // The longest story in the suite: more time than the default 60s.
  test.slow();
  const TASK = "Write homepage copy";

  // 1–2. Sign up and create a workspace: an empty, guided dashboard.
  await newOwner(page, "Ada Lovelace");
  await expect(page.getByRole("heading", { name: /^Good (morning|afternoon|evening), Ada$/ })).toBeVisible();
  await expect(page.getByText("Your workspace is ready")).toBeVisible();

  // 3. Create a project.
  const projectUrl = await createProject(page, "Launch website");

  // 4–5. Add a task to it, assigned to herself.
  await page.getByRole("button", { name: "Add task" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill(TASK);
  await dialog.getByLabel("Priority").selectOption("high");
  await dialog.getByLabel("Assignee").selectOption({ label: "Ada Lovelace" });
  await dialog.getByRole("button", { name: "Create task" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("link", { name: TASK })).toBeVisible();

  // 8. It shows up in My Tasks.
  await page.goto("/my-tasks");
  await expect(page.getByRole("link", { name: TASK })).toBeVisible();

  // 6. Update its status from the list (MYTASK-02).
  await page.getByLabel(`Status of “${TASK}”`).selectOption("in_progress");
  await expect(page.getByRole("region", { name: "In progress" }).getByRole("link", { name: TASK })).toBeVisible();

  // 7. On the board: move it with the keyboard (drag-and-drop's accessible path).
  await page.goto("/tasks?view=board");
  const column = (name: string) => page.getByRole("region", { name });
  await expect(column("In progress").getByRole("link", { name: TASK })).toBeVisible();
  //    Each step waits for what a screen reader would announce, as a person
  //    would wait to hear it (dnd-kit's live region).
  const announced = (text: string) => expect(page.getByRole("status").getByText(text, { exact: true })).toBeAttached();
  await page.getByRole("button", { name: `Move “${TASK}”` }).focus();
  await page.keyboard.press("Space");
  await announced(`“${TASK}” is over In progress.`);
  await page.keyboard.press("ArrowRight");
  await announced(`“${TASK}” is over In review.`);
  await page.keyboard.press("Space");
  await announced(`“${TASK}” moved to In review.`);
  await expect(column("In review").getByRole("link", { name: TASK })).toBeVisible();

  // 9. Complete it with the card's status menu (KAN-04), and it stays done
  //    after a full reload (KAN-03: persisted, not just on screen).
  //    The card moves at once (optimistic); the reload waits for the save itself.
  const saved = page.waitForResponse(
    (r) => r.request().method() === "POST" && (r.request().postData() ?? "").includes('"done"'),
  );
  await column("In review").getByLabel(`Status of “${TASK}”`).selectOption("done");
  await expect(column("Done").getByRole("link", { name: TASK })).toBeVisible();
  await saved;
  await page.reload();
  await expect(column("Done").getByRole("link", { name: TASK })).toBeVisible();

  // 10. Dashboard metrics reflect it (DASH-01) and link to the list (DASH-05).
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Total tasks: 1. Show them" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Completed tasks: 1. Show them" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Overdue tasks: 0. Show them" })).toBeVisible();

  // Project progress is recalculated from its tasks (PDETAIL-03).
  await page.goto(projectUrl);
  await expect(page.getByRole("progressbar", { name: "Launch website progress" })).toHaveAttribute("aria-valuenow", "100");

  // History was recorded by the database along the way (TASK-11).
  const activity = page.getByRole("region", { name: "Activity" });
  await expect(activity.getByText(`completed task “${TASK}”`)).toBeVisible();
});
