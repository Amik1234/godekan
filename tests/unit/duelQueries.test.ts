import { describe, expect, it } from "vitest";
import { GODEKAN_RANKS } from "@/lib/access/roles";
import {
  computeDuelLeaderboard,
  projectDuelForViewer,
  type DuelItem,
} from "@/lib/duels/queries";

describe("computeDuelLeaderboard", () => {
  const users = [
    { id: "u1", name: "Али", slug: "ali" },
    { id: "u2", name: "Магомед", slug: "magomed" },
    { id: "u3", name: "Патимат", slug: "patimat" },
  ];

  it("computes wins, draws, losses, points, and Godekan rank sorted descending", () => {
    const duels = [
      {
        id: "d1",
        status: "finished",
        challenger: "u1",
        opponent: "u2",
        winner: "challenger",
      },
      {
        id: "d2",
        status: "finished",
        challenger: "u1",
        opponent: "u3",
        winner: "draw",
      },
      {
        id: "d3",
        status: "finished",
        challenger: { id: "u2", name: "Магомед", slug: "magomed" },
        opponent: { id: "u3", name: "Патимат", slug: "patimat" },
        winner: "opponent",
      },
    ];

    const leaderboard = computeDuelLeaderboard(duels, users);

    expect(leaderboard).toHaveLength(3);

    // u1: 1 win (3) + 1 draw (1) = 4 pts
    // u3: 1 draw (1) + 1 win (3) = 4 pts
    // u2: 2 losses = 0 pts
    expect(leaderboard[0]).toMatchObject({
      userId: "u1",
      name: "Али",
      slug: "ali",
      wins: 1,
      draws: 1,
      losses: 0,
      points: 4,
      rank: GODEKAN_RANKS[0],
    });
    expect(leaderboard[1]).toMatchObject({
      userId: "u3",
      name: "Патимат",
      slug: "patimat",
      wins: 1,
      draws: 1,
      losses: 0,
      points: 4,
      rank: GODEKAN_RANKS[0],
    });
    expect(leaderboard[2]).toMatchObject({
      userId: "u2",
      name: "Магомед",
      slug: "magomed",
      wins: 0,
      draws: 0,
      losses: 2,
      points: 0,
      rank: GODEKAN_RANKS[0],
    });
  });

  it("ignores non-finished duels and finished duels without a winner", () => {
    const duels = [
      {
        id: "d1",
        status: "open",
        challenger: "u1",
        opponent: null,
        winner: null,
      },
      {
        id: "d2",
        status: "writing",
        challenger: "u1",
        opponent: "u2",
        winner: null,
      },
      {
        id: "d3",
        status: "voting",
        challenger: "u1",
        opponent: "u2",
        winner: "challenger",
      },
      {
        id: "d4",
        status: "cancelled",
        challenger: "u1",
        opponent: "u2",
        winner: "challenger",
      },
      {
        id: "d5",
        status: "finished",
        challenger: "u1",
        opponent: "u2",
        winner: null,
      },
    ];

    const leaderboard = computeDuelLeaderboard(duels, users);
    for (const row of leaderboard) {
      expect(row.points).toBe(0);
      expect(row.wins).toBe(0);
      expect(row.draws).toBe(0);
      expect(row.losses).toBe(0);
    }
  });

  it("promotes Godekan rank when accumulated points cross thresholds", () => {
    const duels = Array.from({ length: 4 }, (_, index) => ({
      id: `d-${index}`,
      status: "finished",
      challenger: "u1",
      opponent: "u2",
      winner: "challenger",
    }));

    const leaderboard = computeDuelLeaderboard(duels, users);
    const ali = leaderboard.find((entry) => entry.userId === "u1");
    expect(ali).toBeDefined();
    expect(ali?.points).toBe(12);
    expect(ali?.wins).toBe(4);
    expect(ali?.rank).toBe(GODEKAN_RANKS[1]); // "Рассказчик" (>= 10)
  });
});

describe("projectDuelForViewer", () => {
  const baseDuel: DuelItem = {
    id: "d1",
    title: "Спор о ветре",
    topic: "Ветер в горах",
    topicAgreedByChallenger: true,
    topicAgreedByOpponent: true,
    language: "russian",
    genre: "prose",
    status: "writing",
    challenger: { id: "u1", name: "Али", slug: "ali" },
    opponent: { id: "u2", name: "Магомед", slug: "magomed" },
    submissionDeadline: null,
    votingDeadline: null,
    challengerText: "Секретный черновик инициатора",
    opponentText: "Секретный черновик соперника",
    hasChallengerText: true,
    hasOpponentText: true,
    winner: null,
  };

  it("redacts rival text during writing while keeping own text and boolean flags", () => {
    const forChallenger = projectDuelForViewer(baseDuel, "u1", false);
    expect(forChallenger.challengerText).toBe("Секретный черновик инициатора");
    expect(forChallenger.opponentText).toBe("");
    expect(forChallenger.hasChallengerText).toBe(true);
    expect(forChallenger.hasOpponentText).toBe(true);

    const forOpponent = projectDuelForViewer(baseDuel, "u2", false);
    expect(forOpponent.challengerText).toBe("");
    expect(forOpponent.opponentText).toBe("Секретный черновик соперника");
    expect(forOpponent.hasChallengerText).toBe(true);
    expect(forOpponent.hasOpponentText).toBe(true);
  });

  it("redacts both texts for non-participants and guests during writing", () => {
    const forGuest = projectDuelForViewer(baseDuel, null, false);
    expect(forGuest.challengerText).toBe("");
    expect(forGuest.opponentText).toBe("");
    expect(forGuest.hasChallengerText).toBe(true);
    expect(forGuest.hasOpponentText).toBe(true);

    const forSpectator = projectDuelForViewer(baseDuel, "u3", false);
    expect(forSpectator.challengerText).toBe("");
    expect(forSpectator.opponentText).toBe("");
  });

  it("reveals both texts during voting, finished, or for moderators", () => {
    const forVoting = projectDuelForViewer(
      { ...baseDuel, status: "voting" },
      null,
      false,
    );
    expect(forVoting.challengerText).toBe("Секретный черновик инициатора");
    expect(forVoting.opponentText).toBe("Секретный черновик соперника");

    const forMod = projectDuelForViewer(baseDuel, "mod-1", true);
    expect(forMod.challengerText).toBe("Секретный черновик инициатора");
    expect(forMod.opponentText).toBe("Секретный черновик соперника");
  });
});
