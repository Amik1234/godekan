export type UserRole = "reader" | "author" | "moderator" | "admin";

export const GODEKAN_RANKS = [
  "Путник",
  "Рассказчик",
  "Мастер слова",
  "Сказитель",
  "Аксакал годекана",
] as const;

export type GodekanRank = (typeof GODEKAN_RANKS)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  reader: "Читатель",
  author: "Автор",
  moderator: "Модератор",
  admin: "Администратор",
};

/**
 * Checks whether a user with the given role is allowed to publish works.
 */
export function canPublishWork(userRole: UserRole): boolean {
  return userRole === "author" || userRole === "moderator" || userRole === "admin";
}

/**
 * Checks whether a user can moderate (hide or delete) a comment on a work.
 * Work authors can hide comments on their own works; moderators and admins can hide or delete any comment.
 */
export function canModerateComment(
  userRole: UserRole,
  isWorkAuthor: boolean,
  action: "hide" | "delete",
): boolean {
  if (userRole === "moderator" || userRole === "admin") {
    return true;
  }

  if (userRole === "author" && isWorkAuthor && action === "hide") {
    return true;
  }

  return false;
}
