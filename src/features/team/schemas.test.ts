import { describe, expect, it } from "vitest";

import { commentSchema } from "@/features/comments/schemas";
import { inviteSchema } from "@/features/team/schemas";
import { notificationHref } from "@/features/workspace/mappers";

const TASK = "d0000000-0000-4000-8000-000000000013";

describe("inviteSchema", () => {
  it("normalises the email so it matches the account's (the database compares lowercase)", () => {
    expect(inviteSchema.parse({ email: "  Lena@PixelStudio.Example ", role: "member" }).email).toBe(
      "lena@pixelstudio.example",
    );
  });

  it("never offers ownership", () => {
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "owner" }).success).toBe(false);
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "admin" }).success).toBe(true);
  });

  it("rejects invalid emails", () => {
    expect(inviteSchema.safeParse({ email: "not an email", role: "member" }).success).toBe(false);
  });
});

describe("commentSchema (COMMENT-05)", () => {
  it("rejects empty and whitespace-only comments", () => {
    expect(commentSchema.safeParse({ taskId: TASK, content: "" }).success).toBe(false);
    expect(commentSchema.safeParse({ taskId: TASK, content: " \n\t " }).success).toBe(false);
  });

  it("trims and accepts real text, up to the database limit", () => {
    expect(commentSchema.parse({ taskId: TASK, content: "  Looks good!  " }).content).toBe("Looks good!");
    expect(commentSchema.safeParse({ taskId: TASK, content: "x".repeat(5001) }).success).toBe(false);
  });
});

describe("notificationHref (NOTIF-04)", () => {
  it("links to the task or project the notification is about", () => {
    expect(notificationHref({ entityType: "task", entityId: TASK })).toBe(`/tasks/${TASK}`);
    expect(notificationHref({ entityType: "project", entityId: "p1" })).toBe("/projects/p1");
    expect(notificationHref({ entityType: "comment", entityId: "c1" })).toBeNull();
    expect(notificationHref({ entityType: null, entityId: null })).toBeNull();
  });
});
