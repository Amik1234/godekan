import { describe, it, expect } from "vitest";
import {
  MOUNTAIN_REACTIONS,
  groupVisibleComments,
  toggleReactionState,
  validateCommentDepth,
} from "@/lib/reactions";

describe("mountain reactions and comment depth", () => {
  it("exposes exact 11 mountain reactions", () => {
    expect(MOUNTAIN_REACTIONS).toHaveLength(11);
    expect(MOUNTAIN_REACTIONS.map((r) => r.key)).toEqual([
      "mudro",
      "ognenno",
      "tronulo",
      "metko",
      "dukh-gor",
      "v-kopilku",
      "banka-meda",
      "kurdyuk",
      "kinzhal",
      "sedlo",
      "chuvyaki",
    ]);
  });

  it("toggles reaction instead of duplicating", () => {
    const added = toggleReactionState([], "mudro");
    expect(added).toEqual({ active: true, next: ["mudro"] });
    const removed = toggleReactionState(added.next, "mudro");
    expect(removed).toEqual({ active: false, next: [] });
  });

  it("rejects comments deeper than 2 levels", () => {
    expect(validateCommentDepth(false)).toBe(true);
    expect(validateCommentDepth(true)).toBe(false);
  });

  it("excludes orphaned replies and computes visibleCount accurately", () => {
    const result = groupVisibleComments([
      { id: 1, parentId: null },
      { id: "2", parentId: "1" },
      { id: 3, parentId: 999 }, // orphaned reply (parent hidden/deleted)
    ]);

    expect(result.topLevelComments).toHaveLength(1);
    expect(result.repliesByParent.get("1")).toHaveLength(1);
    expect(result.repliesByParent.has("999")).toBe(false);
    expect(result.visibleCount).toBe(2);
  });
});
