import { expect, type Page } from "@playwright/test";

// Shared steps, written the way a person uses the app: by visible labels and
// roles. If a test can't find "Create account" by its role and name, a
// screen-reader user probably can't either.

export const PASSWORD = "e2e-Password-2026";

// Setup steps (sign-up, first workspace) hash a password or create rows and
// then render a whole page; with several browsers sharing the local Docker
// stack they can take well over the default 10s expect timeout.
const SETUP_TIMEOUT = { timeout: 30_000 };

/** A unique, never-real address (the .example TLD is reserved). */
export function uniqueEmail(prefix: string): string {
  return `${prefix}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@e2e.example`;
}

export async function signUp(page: Page, { name, email }: { name: string; email: string }) {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/, SETUP_TIMEOUT);
}

export async function createWorkspace(page: Page, name: string) {
  await page.getByLabel("Workspace name").fill(name);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL(/\/dashboard$/, SETUP_TIMEOUT);
}

/** Sign up and create a workspace: a fresh owner on an empty dashboard. */
export async function newOwner(page: Page, name: string) {
  const email = uniqueEmail(name.split(" ")[0].toLowerCase());
  await signUp(page, { name, email });
  await createWorkspace(page, `${name.split(" ")[0]}'s Studio`);
  return { email };
}

export async function signIn(page: Page, email: string, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** Creates a project from the Projects page and lands on it. Returns its URL. */
export async function createProject(page: Page, name: string) {
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Project name").fill(name);
  await dialog.getByLabel("Status").selectOption("active");
  await dialog.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  return page.url();
}
