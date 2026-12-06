export const MOUNTAIN_REACTIONS = [
  { key: "mudro", label: "Мудро", emoji: "📜" },
  { key: "ognenno", label: "Огненно", emoji: "🔥" },
  { key: "tronulo", label: "Тронуло сердце", emoji: "❤️" },
  { key: "metko", label: "Метко", emoji: "🎯" },
  { key: "dukh-gor", label: "Дух гор", emoji: "🏔️" },
  { key: "v-kopilku", label: "В копилку аула", emoji: "🏺" },
  { key: "banka-meda", label: "Банка мёда", emoji: "🍯" },
  { key: "kurdyuk", label: "Баран с курдюком", emoji: "🐏" },
  { key: "kinzhal", label: "Кинжал", emoji: "🗡️" },
  { key: "sedlo", label: "Седло", emoji: "🐎" },
  { key: "chuvyaki", label: "Чувяки", emoji: "🥾" },
] as const;

export type MountainReactionKey = (typeof MOUNTAIN_REACTIONS)[number]["key"];

export const REACTION_LABELS: Record<MountainReactionKey, string> =
  Object.fromEntries(
    MOUNTAIN_REACTIONS.map((reaction) => [reaction.key, reaction.label]),
  ) as Record<MountainReactionKey, string>;

const REACTION_KEY_SET = new Set<string>(
  MOUNTAIN_REACTIONS.map((reaction) => reaction.key),
);

/**
 * Type guard verifying that a value is one of the 6 mountain reaction keys.
 */
export function isMountainReactionKey(
  value: unknown,
): value is MountainReactionKey {
  return typeof value === "string" && REACTION_KEY_SET.has(value);
}

/**
 * Toggles a reaction key in a user's active reaction list without duplicating.
 */
export function toggleReactionState(
  existing: string[],
  reactionKey: MountainReactionKey,
): { active: boolean; next: string[] } {
  const alreadyActive = existing.includes(reactionKey);
  if (alreadyActive) {
    return {
      active: false,
      next: existing.filter((key) => key !== reactionKey),
    };
  }

  return {
    active: true,
    next: [...existing, reactionKey],
  };
}

/**
 * Enforces a maximum comment nesting depth of 2 levels.
 * A reply is allowed only when its parent comment has no parent of its own.
 */
export function validateCommentDepth(parentHasParent: boolean): boolean {
  return !parentHasParent;
}

/**
 * Groups visible comments into top-level comments and replies, excluding orphaned
 * replies whose parentId is not present in topLevelComments.
 */
export function groupVisibleComments<
  T extends { id: string | number; parentId: string | number | null },
>(comments: T[]): {
  topLevelComments: T[];
  repliesByParent: Map<string, T[]>;
  visibleCount: number;
} {
  const topLevelComments = comments.filter((c) => c.parentId === null);
  const topLevelIds = new Set(topLevelComments.map((c) => String(c.id)));
  const repliesByParent = new Map<string, T[]>();
  let replyCount = 0;

  for (const comment of comments) {
    if (comment.parentId !== null) {
      const key = String(comment.parentId);
      if (!topLevelIds.has(key)) {
        continue;
      }
      const list = repliesByParent.get(key) ?? [];
      list.push(comment);
      repliesByParent.set(key, list);
      replyCount += 1;
    }
  }

  return {
    topLevelComments,
    repliesByParent,
    visibleCount: topLevelComments.length + replyCount,
  };
}
