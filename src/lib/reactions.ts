export const MOUNTAIN_REACTIONS = [
  { key: "mudro", label: "Мудро" },
  { key: "ognenno", label: "Огненно" },
  { key: "tronulo", label: "Тронуло сердце" },
  { key: "metko", label: "Метко" },
  { key: "dukh-gor", label: "Дух гор" },
  { key: "v-kopilku", label: "В копилку аула" },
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
