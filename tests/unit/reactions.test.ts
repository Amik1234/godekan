import { describe, it, expect } from "vitest";
import {
  MOUNTAIN_REACTIONS,
  toggleReactionState,
  validateCommentDepth,
} from "@/lib/reactions";

describe("mountain reactions and comment depth", () => {
  it("exposes exact 6 mountain reactions", () => {
    expect(MOUNTAIN_REACTIONS).toHaveLength(6);
    expect(MOUNTAIN_REACTIONS.map((r) => r.key)).toEqual([
      "mudro",
      "ognenno",
      "tronulo",
      "metko",
      "dukh-gor",
      "v-kopilku",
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
});
