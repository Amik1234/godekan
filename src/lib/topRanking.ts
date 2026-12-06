export type TopPeriod = "week" | "month" | "all";

export const TOP_PERIODS: ReadonlyArray<{ slug: TopPeriod; label: string }> = [
  { slug: "week", label: "За неделю" },
  { slug: "month", label: "За месяц" },
  { slug: "all", label: "За всё время" },
];

export interface TopScoreStats {
  reactions: number;
  comments: number;
  ageDays: number;
}

const HALF_LIFE_DAYS: Record<Exclude<TopPeriod, "all">, number> = {
  week: 3,
  month: 14,
};

function toNonNegativeFinite(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return value;
}

/**
 * Computes a weighted TOP score for a work using reactions, comments, and age decay.
 * Safe against zero, negative, and NaN inputs.
 */
export function computeTopScore(
  stats: TopScoreStats,
  period: TopPeriod,
): number {
  const reactions = toNonNegativeFinite(stats.reactions);
  const comments = toNonNegativeFinite(stats.comments);
  const ageDays = toNonNegativeFinite(stats.ageDays);

  const baseScore = reactions + comments * 2;
  if (baseScore === 0) {
    return 0;
  }

  if (period === "all") {
    return baseScore;
  }

  const halfLife = HALF_LIFE_DAYS[period];
  const decay = 1 / (1 + ageDays / halfLife);
  return Number((baseScore * decay).toFixed(4));
}
