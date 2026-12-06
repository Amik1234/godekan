export type ContestStage = "submissions" | "voting" | "finished";

export const CONTEST_STAGES = [
  { slug: "submissions", label: "Приём работ" },
  { slug: "voting", label: "Слепое голосование" },
  { slug: "finished", label: "Итоги подведены" },
] as const;

export const CONTEST_GENRES = [
  { slug: "prose", label: "Проза" },
  { slug: "poetry", label: "Поэзия" },
] as const;

export type ContestGenre = (typeof CONTEST_GENRES)[number]["slug"];

/**
 * Type guard for ContestStage values.
 */
export function isContestStage(value: unknown): value is ContestStage {
  return value === "submissions" || value === "voting" || value === "finished";
}

/**
 * Extracts a primitive ID from a Payload relationship value (string, number, or populated object).
 */
export function extractRelationId(value: unknown): string | number | null {
  if (typeof value === "string" || typeof value === "number") {
    return value;
  }
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string" || typeof id === "number") {
      return id;
    }
  }
  return null;
}

/**
 * Recursively checks whether a Payload `where` query filters by `author` (or `author.*`).
 */
export function hasAuthorFilter(where: unknown): boolean {
  if (!where || typeof where !== "object") {
    return false;
  }
  if (Array.isArray(where)) {
    return where.some((item) => hasAuthorFilter(item));
  }
  const record = where as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const lowerKey = key.toLowerCase();
    if (lowerKey === "author" || lowerKey.startsWith("author.")) {
      return true;
    }
    if ((lowerKey === "and" || lowerKey === "or") && hasAuthorFilter(record[key])) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether a Payload `sort` parameter references `author`.
 */
export function hasAuthorSort(sort: unknown): boolean {
  if (typeof sort === "string") {
    return sort
      .split(",")
      .some((part) => part.trim().replace(/^-/, "").toLowerCase().startsWith("author"));
  }
  if (Array.isArray(sort)) {
    return sort.some((item) => hasAuthorSort(item));
  }
  return false;
}

/**
 * Checks whether a user is allowed to cast a vote for a contest entry.
 * Voting is only allowed during the "voting" stage and self-voting is blocked.
 */
export function canCastContestVote(params: {
  userId: string;
  entryAuthorId: string;
  stage: ContestStage;
}): boolean {
  if (params.stage !== "voting") {
    return false;
  }
  if (!params.userId || params.userId === params.entryAuthorId) {
    return false;
  }
  return true;
}

/**
 * Masks the author of a blind contest entry for non-moderators until the contest is finished.
 */
export function maskBlindEntry<T extends { author?: unknown }>(
  entry: T,
  stage: ContestStage,
  isModerator: boolean,
): Omit<T, "author"> & { author: T["author"] | null } {
  if (stage === "finished" || isModerator) {
    return {
      ...entry,
      author: entry.author,
    };
  }

  return {
    ...entry,
    author: null,
  };
}

/**
 * Computes contest standings sorted by average score descending, then vote count descending.
 */
export function computeContestStandings(
  entries: Array<{ id: string; title: string }>,
  votes: Array<{ entryId: string; score: number }>,
): Array<{ entryId: string; title: string; avgScore: number; voteCount: number }> {
  const stats = new Map<string, { sum: number; count: number }>();

  for (const vote of votes) {
    const current = stats.get(vote.entryId) ?? { sum: 0, count: 0 };
    current.sum += vote.score;
    current.count += 1;
    stats.set(vote.entryId, current);
  }

  return entries
    .map((entry) => {
      const entryStats = stats.get(entry.id);
      if (!entryStats || entryStats.count === 0) {
        return {
          entryId: entry.id,
          title: entry.title,
          avgScore: 0,
          voteCount: 0,
        };
      }
      const avgScore = Math.round((entryStats.sum / entryStats.count) * 100) / 100;
      return {
        entryId: entry.id,
        title: entry.title,
        avgScore,
        voteCount: entryStats.count,
      };
    })
    .sort((a, b) => b.avgScore - a.avgScore || b.voteCount - a.voteCount);
}

/**
 * Formats an ISO date string into a Russian locale date label.
 */
export function formatContestDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
