import { getPayload } from "payload";
import configPromise from "@payload-config";
import {
  getUserRole,
  isModeratorOrAdmin,
  type GodekanRank,
} from "@/lib/access/roles";
import {
  computeContestStandings,
  extractRelationId,
} from "@/lib/contests/rules";
import {
  calculateDuelPoints,
  formatDuelDate,
  isDuelStatus,
  resolveGodekanRank,
  type DuelGenre,
  type DuelStatus,
} from "@/lib/duels/rules";

export interface DuelUserRef {
  id: string | number;
  name: string;
  slug: string | null;
}

export type DuelWinnerSide = "challenger" | "opponent" | "draw";

export interface DuelItem {
  id: string | number;
  title: string;
  topic: string;
  topicAgreedByChallenger: boolean;
  topicAgreedByOpponent: boolean;
  language: string;
  genre: DuelGenre;
  status: DuelStatus;
  challenger: DuelUserRef | null;
  opponent: DuelUserRef | null;
  submissionDeadline: string | null;
  votingDeadline: string | null;
  challengerText: string;
  opponentText: string;
  hasChallengerText: boolean;
  hasOpponentText: boolean;
  winner: DuelWinnerSide | null;
  createdAt?: string;
}

export interface DuelLeaderboardInputDuel {
  id?: string | number;
  status?: unknown;
  challenger?: unknown;
  opponent?: unknown;
  winner?: unknown;
}

export interface DuelLeaderboardInputUser {
  id: string | number;
  name?: unknown;
  slug?: unknown;
}

export interface DuelLeaderboardEntry {
  userId: string;
  name: string;
  slug: string | null;
  wins: number;
  draws: number;
  losses: number;
  duelsPlayed: number;
  points: number;
  rank: GodekanRank;
}

export interface DuelVotesSummary {
  challenger: number;
  opponent: number;
  myVote: "challenger" | "opponent" | null;
}

export interface HallOfFameWinner {
  entryId: string;
  title: string;
  author: DuelUserRef | null;
  avgScore: number;
  voteCount: number;
}

export interface HallOfFameContest {
  id: string | number;
  title: string;
  slug: string;
  genre: "prose" | "poetry";
  winners: HallOfFameWinner[];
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

function isDuelWinnerSide(value: unknown): value is DuelWinnerSide {
  return value === "challenger" || value === "opponent" || value === "draw";
}

function toDuelItem(doc: Record<string, unknown>): DuelItem {
  const status: DuelStatus = isDuelStatus(doc.status) ? doc.status : "open";
  const genre: DuelGenre = doc.genre === "poetry" ? "poetry" : "prose";
  const challengerText =
    typeof doc.challengerText === "string" ? doc.challengerText : "";
  const opponentText =
    typeof doc.opponentText === "string" ? doc.opponentText : "";

  return {
    id: doc.id as string | number,
    title: typeof doc.title === "string" ? doc.title : "Дуэль",
    topic: typeof doc.topic === "string" ? doc.topic : "",
    topicAgreedByChallenger: Boolean(doc.topicAgreedByChallenger),
    topicAgreedByOpponent: Boolean(doc.topicAgreedByOpponent),
    language: typeof doc.language === "string" ? doc.language : "russian",
    genre,
    status,
    challenger: toUserRef(doc.challenger),
    opponent: toUserRef(doc.opponent),
    submissionDeadline:
      typeof doc.submissionDeadline === "string" ? doc.submissionDeadline : null,
    votingDeadline:
      typeof doc.votingDeadline === "string" ? doc.votingDeadline : null,
    challengerText,
    opponentText,
    hasChallengerText:
      typeof doc.hasChallengerText === "boolean"
        ? doc.hasChallengerText
        : challengerText.trim().length > 0,
    hasOpponentText:
      typeof doc.hasOpponentText === "boolean"
        ? doc.hasOpponentText
        : opponentText.trim().length > 0,
    winner: isDuelWinnerSide(doc.winner) ? doc.winner : null,
    createdAt: typeof doc.createdAt === "string" ? doc.createdAt : undefined,
  };
}

/**
 * Redacts rival submission texts before voting starts so participants
 * cannot read each other's drafts in serialized RSC props.
 */
export function projectDuelForViewer(
  duel: DuelItem,
  viewerId: string | number | null,
  isModerator = false,
): DuelItem {
  const hasChallengerText =
    duel.hasChallengerText || duel.challengerText.trim().length > 0;
  const hasOpponentText =
    duel.hasOpponentText || duel.opponentText.trim().length > 0;

  const canRevealAll =
    duel.status === "voting" || duel.status === "finished" || isModerator;

  if (canRevealAll) {
    return {
      ...duel,
      hasChallengerText,
      hasOpponentText,
    };
  }

  const viewerKey =
    viewerId !== null && viewerId !== undefined ? String(viewerId) : null;
  const challengerId = duel.challenger ? String(duel.challenger.id) : null;
  const opponentId = duel.opponent ? String(duel.opponent.id) : null;

  const canSeeChallenger =
    viewerKey !== null && challengerId !== null && viewerKey === challengerId;
  const canSeeOpponent =
    viewerKey !== null && opponentId !== null && viewerKey === opponentId;

  return {
    ...duel,
    challengerText: canSeeChallenger ? duel.challengerText : "",
    opponentText: canSeeOpponent ? duel.opponentText : "",
    hasChallengerText,
    hasOpponentText,
  };
}

export { formatDuelDate };

/**
 * Computes the duel leaderboard from finished duels and user records.
 * Awards 3 points per win, 1 per draw, and 0 per loss, and resolves Godekan ranks.
 */
export function computeDuelLeaderboard(
  duels: DuelLeaderboardInputDuel[],
  users: DuelLeaderboardInputUser[],
): DuelLeaderboardEntry[] {
  const table = new Map<string, DuelLeaderboardEntry>();

  const ensureEntry = (
    userId: string,
    fallbackName?: string,
    fallbackSlug?: string | null,
  ): DuelLeaderboardEntry => {
    const existing = table.get(userId);
    if (existing) {
      if (
        existing.name === "Участник годекана" &&
        fallbackName &&
        fallbackName !== "Участник годекана"
      ) {
        existing.name = fallbackName;
      }
      if (!existing.slug && fallbackSlug) {
        existing.slug = fallbackSlug;
      }
      return existing;
    }

    const created: DuelLeaderboardEntry = {
      userId,
      name: fallbackName?.trim() || "Участник годекана",
      slug: fallbackSlug ?? null,
      wins: 0,
      draws: 0,
      losses: 0,
      duelsPlayed: 0,
      points: 0,
      rank: resolveGodekanRank(0),
    };
    table.set(userId, created);
    return created;
  };

  for (const user of users) {
    const userId = String(user.id);
    const name =
      typeof user.name === "string" && user.name.trim()
        ? user.name.trim()
        : "Участник годекана";
    const slug = typeof user.slug === "string" ? user.slug : null;
    ensureEntry(userId, name, slug);
  }

  for (const duel of duels) {
    if (duel.status !== "finished" || !isDuelWinnerSide(duel.winner)) {
      continue;
    }

    const challengerRef = toUserRef(duel.challenger);
    const opponentRef = toUserRef(duel.opponent);
    if (!challengerRef || !opponentRef) {
      continue;
    }

    const challengerId = String(challengerRef.id);
    const opponentId = String(opponentRef.id);
    if (challengerId === opponentId) {
      continue;
    }

    const challengerRow = ensureEntry(
      challengerId,
      challengerRef.name,
      challengerRef.slug,
    );
    const opponentRow = ensureEntry(
      opponentId,
      opponentRef.name,
      opponentRef.slug,
    );

    challengerRow.duelsPlayed += 1;
    opponentRow.duelsPlayed += 1;

    if (duel.winner === "challenger") {
      challengerRow.wins += 1;
      challengerRow.points += calculateDuelPoints("win");
      opponentRow.losses += 1;
      opponentRow.points += calculateDuelPoints("loss");
    } else if (duel.winner === "opponent") {
      opponentRow.wins += 1;
      opponentRow.points += calculateDuelPoints("win");
      challengerRow.losses += 1;
      challengerRow.points += calculateDuelPoints("loss");
    } else {
      challengerRow.draws += 1;
      challengerRow.points += calculateDuelPoints("draw");
      opponentRow.draws += 1;
      opponentRow.points += calculateDuelPoints("draw");
    }
  }

  const entries = Array.from(table.values()).map((entry) => ({
    ...entry,
    rank: resolveGodekanRank(entry.points),
  }));

  entries.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.draws !== a.draws) return b.draws - a.draws;
    return a.name.localeCompare(b.name, "ru");
  });

  return entries;
}

/**
 * Lists duels with pagination and optional status filter.
 */
export async function listDuels(options?: {
  page?: number;
  limit?: number;
  status?: DuelStatus;
}): Promise<{
  duels: DuelItem[];
  totalDocs: number;
  totalPages: number;
  page: number;
  unavailable: boolean;
}> {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.min(50, Math.max(1, options?.limit ?? 20));

  try {
    const payload = await getPayload({ config: configPromise });
    const result = await payload.find({
      collection: "duels",
      where: options?.status ? { status: { equals: options.status } } : undefined,
      page,
      limit,
      sort: "-createdAt",
      depth: 1,
      overrideAccess: false,
    });

    return {
      duels: result.docs.map((doc) =>
        projectDuelForViewer(
          toDuelItem(doc as unknown as Record<string, unknown>),
          null,
          false,
        ),
      ),
      totalDocs: result.totalDocs,
      totalPages: result.totalPages,
      page: result.page ?? page,
      unavailable: false,
    };
  } catch (error) {
    console.error("[duels] Failed to list duels from Payload:", error);
    return {
      duels: [],
      totalDocs: 0,
      totalPages: 0,
      page: 1,
      unavailable: true,
    };
  }
}

/**
 * Fetches a single duel by ID along with vote totals and the current user's vote.
 */
export async function getDuelById(
  id: string,
  user?: Record<string, unknown> | null,
): Promise<{
  duel: DuelItem | null;
  votes: DuelVotesSummary;
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const typedUser = (user ?? undefined) as Parameters<typeof payload.find>[0]["user"];

    let duelDoc: unknown = null;
    try {
      duelDoc = await payload.findByID({
        collection: "duels",
        id,
        depth: 1,
        overrideAccess: false,
        user: typedUser,
      });
    } catch {
      duelDoc = null;
    }

    if (!duelDoc) {
      return {
        duel: null,
        votes: { challenger: 0, opponent: 0, myVote: null },
        unavailable: false,
      };
    }

    const rawDuel = toDuelItem(duelDoc as Record<string, unknown>);
    const viewerId = extractRelationId(user);
    const isModerator = isModeratorOrAdmin(getUserRole(user));
    const duel = projectDuelForViewer(rawDuel, viewerId, isModerator);
    const viewerKey =
      viewerId !== null && viewerId !== undefined ? String(viewerId) : null;

    const votesResult = await payload.find({
      collection: "duel-votes",
      where: { duel: { equals: duel.id } },
      limit: 1000,
      depth: 0,
      overrideAccess: false,
      user: typedUser,
    });

    let challenger = 0;
    let opponent = 0;
    let myVote: "challenger" | "opponent" | null = null;

    for (const voteDoc of votesResult.docs) {
      const record = voteDoc as unknown as Record<string, unknown>;
      const side = record.side;
      if (side === "challenger") {
        challenger += 1;
      } else if (side === "opponent") {
        opponent += 1;
      }

      const voterId = extractRelationId(record.voter);
      if (
        viewerKey !== null &&
        voterId !== null &&
        String(voterId) === viewerKey &&
        (side === "challenger" || side === "opponent")
      ) {
        myVote = side;
      }
    }

    return {
      duel,
      votes: { challenger, opponent, myVote },
      unavailable: false,
    };
  } catch (error) {
    console.error("[duels] Failed to fetch duel by ID:", error);
    return {
      duel: null,
      votes: { challenger: 0, opponent: 0, myVote: null },
      unavailable: true,
    };
  }
}

/**
 * Fetches finished duels and users to compute the paginated duel leaderboard.
 */
export async function getDuelLeaderboard(options?: {
  page?: number;
  limit?: number;
}): Promise<{
  entries: DuelLeaderboardEntry[];
  totalDocs: number;
  totalPages: number;
  page: number;
  unavailable: boolean;
}> {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.min(100, Math.max(1, options?.limit ?? 50));

  try {
    const payload = await getPayload({ config: configPromise });
    const [duelsResult, usersResult] = await Promise.all([
      payload.find({
        collection: "duels",
        where: { status: { equals: "finished" } },
        limit: 500,
        depth: 1,
        overrideAccess: false,
      }),
      payload.find({
        collection: "users",
        limit: 500,
        depth: 0,
        overrideAccess: false,
      }),
    ]);

    const duels = duelsResult.docs.map(
      (doc) => doc as unknown as DuelLeaderboardInputDuel,
    );
    const users = usersResult.docs.map(
      (doc) => doc as unknown as DuelLeaderboardInputUser,
    );

    const allEntries = computeDuelLeaderboard(duels, users);
    const activeEntries = allEntries.filter((entry) => entry.duelsPlayed > 0);
    const totalDocs = activeEntries.length;
    const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;

    return {
      entries: activeEntries.slice(start, start + limit),
      totalDocs,
      totalPages,
      page: safePage,
      unavailable: false,
    };
  } catch (error) {
    console.error("[duels] Failed to compute duel leaderboard:", error);
    return {
      entries: [],
      totalDocs: 0,
      totalPages: 0,
      page: 1,
      unavailable: true,
    };
  }
}

/**
 * Fetches Hall of Fame data: top duelists with Godekan ranks and winners of finished contests.
 */
export async function getHallOfFame(): Promise<{
  leaderboard: DuelLeaderboardEntry[];
  contestChampions: HallOfFameContest[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const [leaderboardResult, contestsResult] = await Promise.all([
      getDuelLeaderboard({ page: 1, limit: 50 }),
      payload.find({
        collection: "contests",
        where: { stage: { equals: "finished" } },
        limit: 20,
        sort: "-createdAt",
        depth: 0,
        overrideAccess: false,
      }),
    ]);

    if (leaderboardResult.unavailable) {
      return {
        leaderboard: [],
        contestChampions: [],
        unavailable: true,
      };
    }

    const contestChampions: HallOfFameContest[] = [];

    for (const contestDoc of contestsResult.docs) {
      const cRecord = contestDoc as unknown as Record<string, unknown>;
      const contestId = cRecord.id as string | number;

      const [entriesResult, votesResult] = await Promise.all([
        payload.find({
          collection: "contest-entries",
          where: { contest: { equals: contestId } },
          limit: 200,
          depth: 1,
          overrideAccess: false,
        }),
        payload.find({
          collection: "contest-votes",
          where: { contest: { equals: contestId } },
          limit: 1000,
          depth: 0,
          overrideAccess: false,
        }),
      ]);

      const entryAuthorById = new Map<string, DuelUserRef | null>();
      const rawEntries = entriesResult.docs.map((doc) => {
        const record = doc as unknown as Record<string, unknown>;
        const id = String(record.id);
        entryAuthorById.set(id, toUserRef(record.author));
        return {
          id,
          title: typeof record.title === "string" ? record.title : "Без названия",
        };
      });

      const rawVotes = votesResult.docs
        .map((doc) => {
          const record = doc as unknown as Record<string, unknown>;
          const entryId = extractRelationId(record.entry);
          if (entryId === null || typeof record.score !== "number") {
            return null;
          }
          return {
            entryId: String(entryId),
            score: record.score,
          };
        })
        .filter((v): v is { entryId: string; score: number } => v !== null);

      const standings = computeContestStandings(rawEntries, rawVotes).slice(0, 3);

      contestChampions.push({
        id: contestId,
        title: typeof cRecord.title === "string" ? cRecord.title : "Конкурс",
        slug: typeof cRecord.slug === "string" ? cRecord.slug : String(contestId),
        genre: cRecord.genre === "poetry" ? "poetry" : "prose",
        winners: standings.map((row) => ({
          entryId: row.entryId,
          title: row.title,
          author: entryAuthorById.get(row.entryId) ?? null,
          avgScore: row.avgScore,
          voteCount: row.voteCount,
        })),
      });
    }

    return {
      leaderboard: leaderboardResult.entries,
      contestChampions,
      unavailable: false,
    };
  } catch (error) {
    console.error("[duels] Failed to fetch Hall of Fame:", error);
    return {
      leaderboard: [],
      contestChampions: [],
      unavailable: true,
    };
  }
}
