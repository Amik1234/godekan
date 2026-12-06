export type TournamentFormat = "round-robin" | "knockout";

export const TOURNAMENT_FORMATS = [
  { slug: "round-robin", label: "Круговой" },
  { slug: "knockout", label: "На выбывание" },
] as const;

export type TournamentStatus = "registration" | "active" | "finished";

export const TOURNAMENT_STATUSES = [
  { slug: "registration", label: "Регистрация" },
  { slug: "active", label: "Идёт турнир" },
  { slug: "finished", label: "Завершён" },
] as const;

export interface TournamentTeamInput {
  id: string;
  name: string;
}

export interface TournamentMatchInput {
  teamAId: string;
  teamBId: string;
  winnerId: string | null;
  isDraw?: boolean;
}

export interface TeamStandingItem {
  teamId: string;
  name: string;
  wins: number;
  draws: number;
  losses: number;
  matchesPlayed: number;
  winDiff: number;
  points: number;
}

/**
 * Type guard for TournamentFormat values.
 */
export function isTournamentFormat(value: unknown): value is TournamentFormat {
  return value === "round-robin" || value === "knockout";
}

/**
 * Type guard for TournamentStatus values.
 */
export function isTournamentStatus(value: unknown): value is TournamentStatus {
  return (
    value === "registration" || value === "active" || value === "finished"
  );
}

/**
 * Computes team standings sorted by points descending, then win differential descending,
 * then wins descending, then team name ascending.
 */
export function computeTeamStandings(
  teams: TournamentTeamInput[],
  matches: TournamentMatchInput[],
): TeamStandingItem[] {
  if (teams.length === 0) {
    return [];
  }

  const table = new Map<
    string,
    {
      teamId: string;
      name: string;
      wins: number;
      draws: number;
      losses: number;
      matchesPlayed: number;
      points: number;
    }
  >();

  for (const team of teams) {
    if (!team.id || table.has(team.id)) {
      continue;
    }
    table.set(team.id, {
      teamId: team.id,
      name: team.name,
      wins: 0,
      draws: 0,
      losses: 0,
      matchesPlayed: 0,
      points: 0,
    });
  }

  for (const match of matches) {
    if (!match.teamAId || !match.teamBId || match.teamAId === match.teamBId) {
      continue;
    }

    const teamA = table.get(match.teamAId);
    const teamB = table.get(match.teamBId);
    if (!teamA || !teamB) {
      continue;
    }

    if (match.isDraw) {
      teamA.draws += 1;
      teamA.matchesPlayed += 1;
      teamA.points += 1;
      teamB.draws += 1;
      teamB.matchesPlayed += 1;
      teamB.points += 1;
      continue;
    }

    if (match.winnerId === match.teamAId) {
      teamA.wins += 1;
      teamA.matchesPlayed += 1;
      teamA.points += 3;
      teamB.losses += 1;
      teamB.matchesPlayed += 1;
    } else if (match.winnerId === match.teamBId) {
      teamB.wins += 1;
      teamB.matchesPlayed += 1;
      teamB.points += 3;
      teamA.losses += 1;
      teamA.matchesPlayed += 1;
    }
  }

  return Array.from(table.values())
    .map((entry) => ({
      ...entry,
      winDiff: entry.wins - entry.losses,
    }))
    .sort((a, b) => {
      if (b.points !== a.points) {
        return b.points - a.points;
      }
      if (b.winDiff !== a.winDiff) {
        return b.winDiff - a.winDiff;
      }
      if (b.wins !== a.wins) {
        return b.wins - a.wins;
      }
      return a.name.localeCompare(b.name, "ru");
    });
}
