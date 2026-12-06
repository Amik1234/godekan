import { getPayload } from "payload";
import configPromise from "@payload-config";
import { extractRelationId } from "@/lib/contests/rules";
import type { DuelUserRef, DuelWinnerSide } from "@/lib/duels/queries";
import { isDuelStatus, type DuelStatus } from "@/lib/duels/rules";
import {
  computeTeamStandings,
  isTournamentFormat,
  isTournamentStatus,
  type TeamStandingItem,
  type TournamentFormat,
  type TournamentMatchInput,
  type TournamentStatus,
} from "@/lib/tournaments/rules";

export interface TournamentTeam {
  id: string;
  name: string;
  captain: DuelUserRef | null;
  members: DuelUserRef[];
}

export interface TournamentDuelRef {
  id: string | number;
  title: string;
  status: DuelStatus;
  challenger: DuelUserRef | null;
  opponent: DuelUserRef | null;
  winner: DuelWinnerSide | null;
}

export interface TournamentSummary {
  id: string | number;
  title: string;
  slug: string;
  description: string;
  format: TournamentFormat;
  status: TournamentStatus;
  teamCount: number;
  duelCount: number;
}

export interface TournamentDetail {
  id: string | number;
  title: string;
  slug: string;
  description: string;
  format: TournamentFormat;
  status: TournamentStatus;
  teams: TournamentTeam[];
  duels: TournamentDuelRef[];
}

function toUserRef(value: unknown): DuelUserRef | null {
  if (!value) return null;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const id = extractRelationId(record);
    if (id === null) return null;
    const rawName = typeof record.name === "string" ? record.name.trim() : "";
    return {
      id,
      name: rawName || "Участник годекана",
      slug: typeof record.slug === "string" ? record.slug : null,
    };
  }
  if (typeof value === "string" || typeof value === "number") {
    return {
      id: value,
      name: "Участник годекана",
      slug: null,
    };
  }
  return null;
}

function toTeams(rawTeams: unknown): TournamentTeam[] {
  if (!Array.isArray(rawTeams)) return [];

  return rawTeams
    .map((item, index) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const id =
        typeof record.id === "string" && record.id
          ? record.id
          : `team-${index + 1}`;
      const name =
        typeof record.name === "string" && record.name.trim()
          ? record.name.trim()
          : `Команда ${index + 1}`;
      const captain = toUserRef(record.captain);
      const rawMembers = Array.isArray(record.members) ? record.members : [];
      const members = rawMembers
        .map((member) => toUserRef(member))
        .filter((member): member is DuelUserRef => member !== null);

      return {
        id,
        name,
        captain,
        members,
      };
    })
    .filter((team): team is TournamentTeam => team !== null);
}

function toDuels(rawDuels: unknown): TournamentDuelRef[] {
  if (!Array.isArray(rawDuels)) return [];

  return rawDuels
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const id = extractRelationId(record);
      if (id === null) return null;

      const status: DuelStatus = isDuelStatus(record.status)
        ? record.status
        : "open";
      const winner: DuelWinnerSide | null =
        record.winner === "challenger" ||
        record.winner === "opponent" ||
        record.winner === "draw"
          ? record.winner
          : null;

      return {
        id,
        title: typeof record.title === "string" ? record.title : "Дуэль",
        status,
        challenger: toUserRef(record.challenger),
        opponent: toUserRef(record.opponent),
        winner,
      };
    })
    .filter((duel): duel is TournamentDuelRef => duel !== null);
}

function toTournamentSummary(doc: Record<string, unknown>): TournamentSummary {
  const format: TournamentFormat = isTournamentFormat(doc.format)
    ? doc.format
    : "round-robin";
  const status: TournamentStatus = isTournamentStatus(doc.status)
    ? doc.status
    : "registration";
  const teams = Array.isArray(doc.teams) ? doc.teams : [];
  const duels = Array.isArray(doc.duels) ? doc.duels : [];

  return {
    id: doc.id as string | number,
    title: typeof doc.title === "string" ? doc.title : "Турнир",
    slug: typeof doc.slug === "string" ? doc.slug : String(doc.id ?? ""),
    description: typeof doc.description === "string" ? doc.description : "",
    format,
    status,
    teamCount: teams.length,
    duelCount: duels.length,
  };
}

function buildTournamentMatches(
  teams: TournamentTeam[],
  duels: TournamentDuelRef[],
): TournamentMatchInput[] {
  const userToTeam = new Map<string, string>();
  for (const team of teams) {
    if (team.captain) {
      userToTeam.set(String(team.captain.id), team.id);
    }
    for (const member of team.members) {
      userToTeam.set(String(member.id), team.id);
    }
  }

  const matches: TournamentMatchInput[] = [];
  for (const duel of duels) {
    if (duel.status !== "finished" || !duel.challenger || !duel.opponent) {
      continue;
    }

    const teamAId = userToTeam.get(String(duel.challenger.id));
    const teamBId = userToTeam.get(String(duel.opponent.id));
    if (!teamAId || !teamBId || teamAId === teamBId) {
      continue;
    }

    if (duel.winner === "draw") {
      matches.push({ teamAId, teamBId, winnerId: null, isDraw: true });
    } else if (duel.winner === "challenger") {
      matches.push({ teamAId, teamBId, winnerId: teamAId });
    } else if (duel.winner === "opponent") {
      matches.push({ teamAId, teamBId, winnerId: teamBId });
    }
  }

  return matches;
}

/**
 * Lists all team tournaments ordered by creation date descending.
 */
export async function listTournaments(): Promise<{
  tournaments: TournamentSummary[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const result = await payload.find({
      collection: "tournaments",
      limit: 50,
      sort: "-createdAt",
      depth: 0,
      overrideAccess: false,
    });

    return {
      tournaments: result.docs.map((doc) =>
        toTournamentSummary(doc as unknown as Record<string, unknown>),
      ),
      unavailable: false,
    };
  } catch (error) {
    console.error(
      "[tournaments] Failed to list tournaments from Payload:",
      error,
    );
    return { tournaments: [], unavailable: true };
  }
}

/**
 * Fetches a single tournament by slug along with computed team standings.
 */
export async function getTournamentBySlug(
  slug: string,
  user?: Record<string, unknown> | null,
): Promise<{
  tournament: TournamentDetail | null;
  standings: TeamStandingItem[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const typedUser = (user ?? undefined) as Parameters<
      typeof payload.find
    >[0]["user"];

    const result = await payload.find({
      collection: "tournaments",
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
      overrideAccess: false,
      user: typedUser,
    });

    const doc = result.docs[0];
    if (!doc) {
      return { tournament: null, standings: [], unavailable: false };
    }

    const record = doc as unknown as Record<string, unknown>;
    const teams = toTeams(record.teams);
    const duels = toDuels(record.duels);
    const matches = buildTournamentMatches(teams, duels);
    const standings = computeTeamStandings(
      teams.map((team) => ({ id: team.id, name: team.name })),
      matches,
    );

    const tournament: TournamentDetail = {
      id: record.id as string | number,
      title: typeof record.title === "string" ? record.title : "Турнир",
      slug: typeof record.slug === "string" ? record.slug : slug,
      description:
        typeof record.description === "string" ? record.description : "",
      format: isTournamentFormat(record.format)
        ? record.format
        : "round-robin",
      status: isTournamentStatus(record.status)
        ? record.status
        : "registration",
      teams,
      duels,
    };

    return {
      tournament,
      standings,
      unavailable: false,
    };
  } catch (error) {
    console.error(
      `[tournaments] Failed to load tournament "${slug}" from Payload:`,
      error,
    );
    return { tournament: null, standings: [], unavailable: true };
  }
}
