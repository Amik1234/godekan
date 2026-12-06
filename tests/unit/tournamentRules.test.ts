import { describe, expect, it } from "vitest";
import { computeTeamStandings } from "@/lib/tournaments/rules";

describe("computeTeamStandings", () => {
  it("returns empty array when teams list is empty", () => {
    expect(computeTeamStandings([], [])).toEqual([]);
    expect(
      computeTeamStandings([], [{ teamAId: "t1", teamBId: "t2", winnerId: "t1" }]),
    ).toEqual([]);
  });

  it("returns zeroed standings when matches list is empty", () => {
    const standings = computeTeamStandings(
      [
        { id: "t2", name: "Горцы" },
        { id: "t1", name: "Абреки" },
      ],
      [],
    );

    expect(standings).toEqual([
      {
        teamId: "t1",
        name: "Абреки",
        wins: 0,
        draws: 0,
        losses: 0,
        matchesPlayed: 0,
        winDiff: 0,
        points: 0,
      },
      {
        teamId: "t2",
        name: "Горцы",
        wins: 0,
        draws: 0,
        losses: 0,
        matchesPlayed: 0,
        winDiff: 0,
        points: 0,
      },
    ]);
  });

  it("sorts teams by points descending and then by win differential", () => {
    const teams = [
      { id: "t1", name: "Альфа" },
      { id: "t2", name: "Бета" },
      { id: "t3", name: "Гамма" },
    ];

    // t1: 1 win, 1 loss -> 3 pts, winDiff = 0
    // t2: 1 win, 0 losses -> 3 pts, winDiff = +1
    // t3: 0 wins, 1 loss -> 0 pts, winDiff = -1
    const matches = [
      { teamAId: "t1", teamBId: "t3", winnerId: "t1" },
      { teamAId: "t2", teamBId: "t1", winnerId: "t2" },
    ];

    const standings = computeTeamStandings(teams, matches);

    expect(standings.map((item) => item.teamId)).toEqual(["t2", "t1", "t3"]);
    expect(standings[0]).toEqual({
      teamId: "t2",
      name: "Бета",
      wins: 1,
      draws: 0,
      losses: 0,
      matchesPlayed: 1,
      winDiff: 1,
      points: 3,
    });
    expect(standings[1]).toEqual({
      teamId: "t1",
      name: "Альфа",
      wins: 1,
      draws: 0,
      losses: 1,
      matchesPlayed: 2,
      winDiff: 0,
      points: 3,
    });
    expect(standings[2]).toEqual({
      teamId: "t3",
      name: "Гамма",
      wins: 0,
      draws: 0,
      losses: 1,
      matchesPlayed: 1,
      winDiff: -1,
      points: 0,
    });
  });

  it("handles draws and ignores unfinished or invalid matches", () => {
    const teams = [
      { id: "t1", name: "Слово" },
      { id: "t2", name: "Перо" },
    ];

    const matches = [
      { teamAId: "t1", teamBId: "t2", winnerId: null, isDraw: true },
      { teamAId: "t1", teamBId: "t2", winnerId: null, isDraw: false },
      { teamAId: "t1", teamBId: "t1", winnerId: "t1" },
    ];

    const standings = computeTeamStandings(teams, matches);

    expect(standings).toEqual([
      {
        teamId: "t2",
        name: "Перо",
        wins: 0,
        draws: 1,
        losses: 0,
        matchesPlayed: 1,
        winDiff: 0,
        points: 1,
      },
      {
        teamId: "t1",
        name: "Слово",
        wins: 0,
        draws: 1,
        losses: 0,
        matchesPlayed: 1,
        winDiff: 0,
        points: 1,
      },
    ]);
  });
});
