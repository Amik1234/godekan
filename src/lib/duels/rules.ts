import { GODEKAN_RANKS, type GodekanRank } from "../access/roles";

export type DuelStatus =
  | "open"
  | "writing"
  | "voting"
  | "finished"
  | "cancelled";

export const DUEL_STATUSES = [
  { slug: "open", label: "Открыта" },
  { slug: "writing", label: "Написание" },
  { slug: "voting", label: "Голосование" },
  { slug: "finished", label: "Завершена" },
  { slug: "cancelled", label: "Отменена" },
] as const;

export const DUEL_GENRES = [
  { slug: "prose", label: "Проза" },
  { slug: "poetry", label: "Поэзия" },
] as const;

export type DuelGenre = (typeof DUEL_GENRES)[number]["slug"];

export type DuelOutcome = "win" | "draw" | "loss";

/**
 * Type guard for DuelStatus values.
 */
export function isDuelStatus(value: unknown): value is DuelStatus {
  return (
    value === "open" ||
    value === "writing" ||
    value === "voting" ||
    value === "finished" ||
    value === "cancelled"
  );
}

const RANK_THRESHOLDS: ReadonlyArray<{ minPoints: number; rank: GodekanRank }> =
  [
    { minPoints: 100, rank: GODEKAN_RANKS[4] },
    { minPoints: 60, rank: GODEKAN_RANKS[3] },
    { minPoints: 30, rank: GODEKAN_RANKS[2] },
    { minPoints: 10, rank: GODEKAN_RANKS[1] },
    { minPoints: 0, rank: GODEKAN_RANKS[0] },
  ];

/**
 * Checks whether a user can accept an open duel.
 * Only open duels can be accepted, and the challenger cannot accept their own duel.
 */
export function canAcceptDuel(params: {
  challengerId: string;
  userId: string;
  status: DuelStatus;
}): boolean {
  if (params.status !== "open") {
    return false;
  }
  if (!params.challengerId || !params.userId) {
    return false;
  }
  return params.challengerId !== params.userId;
}

/**
 * Checks whether the duel submission deadline has passed.
 * Returns false if either timestamp is invalid.
 */
export function isSubmissionExpired(
  deadlineIso: string,
  nowIso: string,
): boolean {
  const deadlineMs = Date.parse(deadlineIso);
  const nowMs = Date.parse(nowIso);
  if (Number.isNaN(deadlineMs) || Number.isNaN(nowMs)) {
    return false;
  }
  return nowMs > deadlineMs;
}

/**
 * Calculates ranking points awarded for a duel outcome.
 */
export function calculateDuelPoints(outcome: DuelOutcome): number {
  switch (outcome) {
    case "win":
      return 3;
    case "draw":
      return 1;
    case "loss":
      return 0;
  }
}

/**
 * Maps accumulated points to one of the 5 Godekan ranks.
 * Negative or NaN values default to the entry rank ("Путник").
 */
export function resolveGodekanRank(points: number): GodekanRank {
  if (!Number.isFinite(points) || points < 0) {
    return GODEKAN_RANKS[0];
  }
  for (const tier of RANK_THRESHOLDS) {
    if (points >= tier.minPoints) {
      return tier.rank;
    }
  }
  return GODEKAN_RANKS[0];
}

/**
 * Checks whether a user is allowed to vote in a duel.
 * Voting is only allowed in the "voting" status, and participants cannot vote in their own duel.
 */
export function canVoteInDuel(params: {
  userId: string;
  challengerId: string;
  opponentId: string;
  status: DuelStatus;
}): boolean {
  if (params.status !== "voting" || !params.userId) {
    return false;
  }
  return (
    params.userId !== params.challengerId &&
    params.userId !== params.opponentId
  );
}

/**
 * Formats an ISO date string in Russian locale for duel deadlines.
 */
export function formatDuelDate(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}
