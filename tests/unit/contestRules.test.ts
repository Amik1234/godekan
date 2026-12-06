import { describe, it, expect } from "vitest";
import {
  canCastContestVote,
  hasAuthorFilter,
  hasAuthorSort,
  maskBlindEntry,
  computeContestStandings,
} from "@/lib/contests/rules";

describe("blind contest rules", () => {
  it("blocks self-voting and voting outside voting stage", () => {
    expect(canCastContestVote({ userId: "u1", entryAuthorId: "u1", stage: "voting" })).toBe(false);
    expect(canCastContestVote({ userId: "u2", entryAuthorId: "u1", stage: "submissions" })).toBe(false);
    expect(canCastContestVote({ userId: "u2", entryAuthorId: "u1", stage: "finished" })).toBe(false);
    expect(canCastContestVote({ userId: "u2", entryAuthorId: "u1", stage: "voting" })).toBe(true);
  });

  it("masks author before finished stage for non-moderators", () => {
    const masked = maskBlindEntry({ id: "e1", title: "Текст", author: "u1" }, "voting", false);
    expect(masked.author).toBeNull();

    const modView = maskBlindEntry({ id: "e1", title: "Текст", author: "u1" }, "voting", true);
    expect(modView.author).toBe("u1");

    const revealed = maskBlindEntry({ id: "e1", title: "Текст", author: "u1" }, "finished", false);
    expect(revealed.author).toBe("u1");
  });

  it("computes average score standings cleanly", () => {
    const standings = computeContestStandings(
      [
        { id: "e1", title: "А" },
        { id: "e2", title: "Б" },
        { id: "e3", title: "В" },
      ],
      [
        { entryId: "e1", score: 8 },
        { entryId: "e1", score: 10 },
        { entryId: "e2", score: 7 },
      ],
    );
    expect(standings[0]).toEqual({ entryId: "e1", title: "А", avgScore: 9, voteCount: 2 });
    expect(standings[1]).toEqual({ entryId: "e2", title: "Б", avgScore: 7, voteCount: 1 });
    expect(standings[2]).toEqual({ entryId: "e3", title: "В", avgScore: 0, voteCount: 0 });
  });

  it("detects author filters recursively in where queries", () => {
    expect(hasAuthorFilter({ author: { equals: "u1" } })).toBe(true);
    expect(hasAuthorFilter({ "author.id": { equals: "u1" } })).toBe(true);
    expect(
      hasAuthorFilter({
        and: [{ contest: { equals: "c1" } }, { or: [{ author: { equals: "u1" } }] }],
      }),
    ).toBe(true);
    expect(
      hasAuthorFilter({
        AND: [{ contest: { equals: "c1" } }, { OR: [{ author: { equals: "u1" } }] }],
      }),
    ).toBe(true);
    expect(hasAuthorFilter({ contest: { equals: "c1" } })).toBe(false);
    expect(hasAuthorFilter(undefined)).toBe(false);
  });

  it("detects author sort references", () => {
    expect(hasAuthorSort("author")).toBe(true);
    expect(hasAuthorSort(["-createdAt", "-author"])).toBe(true);
    expect(hasAuthorSort("-createdAt")).toBe(false);
  });
});
