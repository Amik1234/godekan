import type { CollectionConfig } from "payload";
import {
  GODEKAN_RANKS,
  ROLE_LABELS,
  getUserRole,
  isModeratorOrAdmin,
  isSuperAdminEmail,
  type UserRole,
} from "../lib/access/roles";

function isAdminRole(user: unknown): boolean {
  return Boolean(
    user &&
      typeof user === "object" &&
      "role" in user &&
      (user as { role?: unknown }).role === "admin" &&
      "email" in user &&
      isSuperAdminEmail((user as { email?: unknown }).email),
  );
}

export const Users: CollectionConfig = {
  slug: "users",
  auth: true,
  labels: {
    singular: "Пользователь",
    plural: "Пользователи",
  },
  admin: {
    useAsTitle: "name",
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, originalDoc, req }) => {
        if (!data) return data;
        const targetEmail =
          typeof data.email === "string"
            ? data.email
            : originalDoc && typeof originalDoc.email === "string"
              ? originalDoc.email
              : undefined;

        if (isSuperAdminEmail(targetEmail)) {
          data.role = "admin";
          return data;
        }

        if (isAdminRole(req.user)) {
          if (data.role === "admin") {
            data.role = "moderator";
          }
          return data;
        }
        if (operation === "create") {
          data.role = data.role === "author" ? "author" : "reader";
        } else if (operation === "update") {
          const prevRole =
            originalDoc && typeof originalDoc.role === "string"
              ? originalDoc.role
              : "reader";
          const safePrevRole = prevRole === "admin" ? "moderator" : prevRole;
          data.role =
            safePrevRole === "reader" && data.role === "author"
              ? "author"
              : safePrevRole;
        }
        return data;
      },
    ],
  },
  access: {
    admin: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
    read: () => true,
    create: () => true,
    update: ({ req, id }) => {
      if (!req.user) return false;
      if (isAdminRole(req.user)) return true;
      return req.user.id === id;
    },
    delete: ({ req }) => isAdminRole(req.user),
  },
  fields: [
    {
      name: "email",
      type: "email",
      required: true,
      unique: true,
      label: "Электронная почта",
      access: {
        read: ({ req, doc }) =>
          Boolean(
            req.user && (isAdminRole(req.user) || req.user.id === doc?.id),
          ),
      },
    },
    {
      name: "name",
      type: "text",
      required: true,
      label: "Имя",
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      label: "Слаг",
    },
    {
      name: "bio",
      type: "textarea",
      label: "Биография",
    },
    {
      name: "aulOrigin",
      type: "text",
      label: "Родной аул",
    },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "reader",
      label: "Роль",
      access: {
        create: () => true,
        update: ({ req, id }) =>
          isAdminRole(req.user) ||
          Boolean(req.user && id !== undefined && String(req.user.id) === String(id)),
      },
      options: (Object.keys(ROLE_LABELS) as UserRole[]).map((value) => ({
        label: ROLE_LABELS[value],
        value,
      })),
    },
    {
      name: "rankTitle",
      type: "select",
      required: true,
      defaultValue: GODEKAN_RANKS[0],
      label: "Звание на годекане",
      access: {
        create: () => true,
        update: ({ req, id }) =>
          isAdminRole(req.user) ||
          Boolean(req.user && id !== undefined && String(req.user.id) === String(id)),
      },
      options: GODEKAN_RANKS.map((rank) => ({
        label: rank,
        value: rank,
      })),
    },
  ],
};
