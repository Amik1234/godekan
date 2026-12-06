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

export const SUPER_ADMIN_EMAIL = "amir-mevlutov@mail.ru";

export function isSuperAdminEmail(email: unknown): boolean {
  return (
    typeof email === "string" &&
    email.trim().toLowerCase() === SUPER_ADMIN_EMAIL
  );
}

/**
 * Extracts a typed UserRole from a Payload user object, or null if invalid/absent.
 */
export function getUserRole(user: unknown): UserRole | null {
  if (user && typeof user === "object" && "role" in user) {
    const role = (user as { role?: unknown }).role;
    if (
      role === "reader" ||
      role === "author" ||
      role === "moderator" ||
      role === "admin"
    ) {
      return role;
    }
  }
  return null;
}

/**
 * Checks whether a role has moderator or administrator privileges.
 */
export function isModeratorOrAdmin(role: UserRole | null): boolean {
  return role === "moderator" || role === "admin";
}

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
