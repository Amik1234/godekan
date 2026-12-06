import { describe, it, expect } from "vitest";
import { canPublishWork, canModerateComment } from "@/lib/access/roles";

describe("role access helpers", () => {
  it("allows only author, moderator, admin to publish works", () => {
    expect(canPublishWork("reader")).toBe(false);
    expect(canPublishWork("author")).toBe(true);
    expect(canPublishWork("moderator")).toBe(true);
    expect(canPublishWork("admin")).toBe(true);
  });

  it("allows work author to hide comments but only moderator/admin to delete", () => {
    expect(canModerateComment("reader", false, "hide")).toBe(false);
    expect(canModerateComment("reader", true, "hide")).toBe(false);
    expect(canModerateComment("author", false, "hide")).toBe(false);
    expect(canModerateComment("author", true, "hide")).toBe(true);
    expect(canModerateComment("author", true, "delete")).toBe(false);
    expect(canModerateComment("moderator", false, "hide")).toBe(true);
    expect(canModerateComment("moderator", false, "delete")).toBe(true);
    expect(canModerateComment("admin", false, "hide")).toBe(true);
    expect(canModerateComment("admin", false, "delete")).toBe(true);
  });
});
