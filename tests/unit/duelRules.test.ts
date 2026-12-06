import { describe, expect, it } from "vitest";
import { GODEKAN_RANKS } from "@/lib/access/roles";
import {
  calculateDuelPoints,
  canAcceptDuel,
  isSubmissionExpired,
  resolveGodekanRank,
} from "@/lib/duels/rules";

describe("canAcceptDuel", () => {
  it("allows another user to accept an open duel", () => {
    expect(
      canAcceptDuel({
        challengerId: "user-1",
        userId: "user-2",
        status: "open",
      }),
    ).toBe(true);
  });

  it("blocks the challenger from accepting their own duel", () => {
    expect(
      canAcceptDuel({
        challengerId: "user-1",
        userId: "user-1",
        status: "open",
      }),
    ).toBe(false);
  });

  it("blocks accepting when userId or challengerId is empty", () => {
    expect(
      canAcceptDuel({
        challengerId: "user-1",
        userId: "",
        status: "open",
      }),
    ).toBe(false);
    expect(
      canAcceptDuel({
        challengerId: "",
        userId: "user-2",
        status: "open",
      }),
    ).toBe(false);
  });

  it("blocks accepting when duel status is not open", () => {
    for (const status of ["writing", "voting", "finished", "cancelled"] as const) {
      expect(
        canAcceptDuel({
          challengerId: "user-1",
          userId: "user-2",
          status,
        }),
      ).toBe(false);
    }
  });
});

describe("isSubmissionExpired", () => {
  it("returns false when current time is before deadline", () => {
    expect(
      isSubmissionExpired("2026-12-10T12:00:00.000Z", "2026-12-10T11:59:59.000Z"),
    ).toBe(false);
  });

  it("returns true when current time is after deadline", () => {
    expect(
      isSubmissionExpired("2026-12-10T12:00:00.000Z", "2026-12-10T12:00:01.000Z"),
    ).toBe(true);
  });

  it("returns false for invalid date strings", () => {
    expect(isSubmissionExpired("not-a-date", "2026-12-10T12:00:00.000Z")).toBe(
      false,
    );
    expect(isSubmissionExpired("2026-12-10T12:00:00.000Z", "invalid")).toBe(
      false,
    );
  });
});

describe("calculateDuelPoints", () => {
  it("awards 3 points for win, 1 for draw, 0 for loss", () => {
    expect(calculateDuelPoints("win")).toBe(3);
    expect(calculateDuelPoints("draw")).toBe(1);
    expect(calculateDuelPoints("loss")).toBe(0);
  });
});

describe("resolveGodekanRank", () => {
  it("maps non-negative points across all 5 GODEKAN_RANKS monotonically", () => {
    expect(resolveGodekanRank(0)).toBe(GODEKAN_RANKS[0]);
    expect(resolveGodekanRank(9)).toBe(GODEKAN_RANKS[0]);
    expect(resolveGodekanRank(10)).toBe(GODEKAN_RANKS[1]);
    expect(resolveGodekanRank(29)).toBe(GODEKAN_RANKS[1]);
    expect(resolveGodekanRank(30)).toBe(GODEKAN_RANKS[2]);
    expect(resolveGodekanRank(59)).toBe(GODEKAN_RANKS[2]);
    expect(resolveGodekanRank(60)).toBe(GODEKAN_RANKS[3]);
    expect(resolveGodekanRank(99)).toBe(GODEKAN_RANKS[3]);
    expect(resolveGodekanRank(100)).toBe(GODEKAN_RANKS[4]);
    expect(resolveGodekanRank(500)).toBe(GODEKAN_RANKS[4]);
  });

  it("returns Путник for negative numbers and NaN", () => {
    expect(resolveGodekanRank(-1)).toBe("Путник");
    expect(resolveGodekanRank(-100)).toBe("Путник");
    expect(resolveGodekanRank(Number.NaN)).toBe("Путник");
  });
});
