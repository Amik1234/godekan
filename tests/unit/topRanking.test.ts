import { describe, it, expect } from "vitest";
import { computeTopScore } from "@/lib/topRanking";

describe("top ranking formula", () => {
  it("returns 0 for empty stats without NaN", () => {
    expect(computeTopScore({ reactions: 0, comments: 0, ageDays: 0 }, "week")).toBe(0);
    expect(computeTopScore({ reactions: 0, comments: 0, ageDays: -2 }, "month")).toBe(0);
  });

  it("handles NaN or negative inputs safely without returning NaN", () => {
    expect(
      computeTopScore(
        { reactions: Number.NaN, comments: Number.NaN, ageDays: Number.NaN },
        "week",
      ),
    ).toBe(0);
    expect(computeTopScore({ reactions: -5, comments: -3, ageDays: -10 }, "all")).toBe(0);
  });

  it("applies time decay for week/month and pure weighted sum for all", () => {
    const fresh = computeTopScore({ reactions: 10, comments: 4, ageDays: 1 }, "week");
    const older = computeTopScore({ reactions: 10, comments: 4, ageDays: 6 }, "week");
    const monthFresh = computeTopScore({ reactions: 10, comments: 4, ageDays: 1 }, "month");
    const monthOlder = computeTopScore({ reactions: 10, comments: 4, ageDays: 20 }, "month");
    const allTime = computeTopScore({ reactions: 10, comments: 4, ageDays: 100 }, "all");
    const allTimeFresh = computeTopScore({ reactions: 10, comments: 4, ageDays: 1 }, "all");

    expect(fresh).toBeGreaterThan(older);
    expect(monthFresh).toBeGreaterThan(monthOlder);
    expect(allTime).toBeGreaterThan(0);
    expect(allTime).toBe(allTimeFresh);
  });
});
