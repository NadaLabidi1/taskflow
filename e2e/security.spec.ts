import { expect, test } from "@playwright/test";

import { PASSWORD, createProject, newOwner, signIn, uniqueEmail } from "./helpers";

// Authentication guards (AUTH-03, -04, -05) and workspace isolation (WORK-03,
// PDETAIL-01, PRD §19 security tests), through the real UI.

test("signed-out visitors are sent to sign in, then back to where they were going", async ({ page }) => {
  await page.goto("/projects?status=active");
  await expect(page).toHaveURL(/\/login\?next=%2Fprojects%3Fstatus%3Dactive$/);
});

test("a wrong password gets a clear message and keeps the email", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("nobody@e2e.example");
  await page.getByLabel("Password").fill("not-the-password-1");
  await page.getByRole("button", { name: "Sign in" }).click();
  // Scoped to <main>: Next.js's route announcer is also a (hidden) alert.
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("That email and password don't match an account.");
  await expect(page.getByLabel("Email")).toHaveValue("nobody@e2e.example");
});

test("signing out ends the session and protects pages again", async ({ page }) => {
  const { email } = await newOwner(page, "Grace Hopper");
  await page.getByRole("button", { name: /Grace Hopper/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login\?next=%2Fsettings$/);

  // And signing back in returns to the requested page.
  await signIn(page, email, "/settings");
  await expect(page).toHaveURL(/\/settings$/);
});

test("one workspace can't see another's projects, even with the link", async ({ browser }) => {
  // Two people, two separate browsers (separate cookies), two workspaces.
  const alice = await browser.newContext();
  const bob = await browser.newContext();
  const alicePage = await alice.newPage();
  const bobPage = await bob.newPage();

  await newOwner(alicePage, "Alice Martin");
  const secretUrl = await createProject(alicePage, "Confidential rebrand");

  await newOwner(bobPage, "Bob Tremblay");
  await bobPage.goto("/projects");
  await expect(bobPage.getByText("Confidential rebrand")).toHaveCount(0);

  // The direct link gives the same "not found" as a deleted project, so it
  // doesn't even confirm the project exists.
  await bobPage.goto(new URL(secretUrl).pathname);
  await expect(bobPage.getByText("Project not found")).toBeVisible();

  await alice.close();
  await bob.close();
});

test("an invitation joins the right person to the workspace, once", async ({ browser }) => {
  // Three people sign up in this one test.
  test.slow();
  const owner = await (await browser.newContext()).newPage();
  await newOwner(owner, "Olivia Owner");

  // The owner invites someone and gets a link to share.
  const inviteeEmail = uniqueEmail("invitee");
  await owner.goto("/team");
  await owner.getByRole("button", { name: "Invite member" }).click();
  const dialog = owner.getByRole("dialog");
  await dialog.getByLabel("Email").fill(inviteeEmail);
  await dialog.getByRole("button", { name: "Create invitation" }).click();
  const link = await dialog.getByLabel("Invitation link").inputValue();
  const invitePath = new URL(link).pathname;

  // A different signed-in person can't use it.
  const stranger = await (await browser.newContext()).newPage();
  await newOwner(stranger, "Sam Stranger");
  await stranger.goto(invitePath);
  await expect(stranger.getByRole("heading", { name: "Wrong account" })).toBeVisible();

  // The invitee signs up through the link and lands on the invitation, not onboarding.
  const invitee = await (await browser.newContext()).newPage();
  await invitee.goto(invitePath);
  await expect(invitee).toHaveURL(/\/login\?next=/);
  await invitee.getByRole("link", { name: "Create an account" }).click();
  await invitee.getByLabel("Full name").fill("Ivy Invitee");
  await invitee.getByLabel("Work email").fill(inviteeEmail);
  await invitee.getByLabel("Password").fill(PASSWORD);
  await invitee.getByRole("button", { name: "Create account" }).click();
  await expect(invitee.getByRole("heading", { name: "Join Olivia's Studio" })).toBeVisible();
  await invitee.getByRole("button", { name: "Join Olivia's Studio" }).click();
  await expect(invitee).toHaveURL(/\/dashboard$/);

  // The owner now sees her in the team, as a member.
  await owner.goto("/team");
  await expect(owner.getByLabel("Role of Ivy Invitee")).toHaveValue("member");

  // The link is spent.
  await invitee.goto(invitePath);
  await expect(invitee.getByText("This invitation has already been used.")).toBeVisible();
});
