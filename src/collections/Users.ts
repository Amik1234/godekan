import type { CollectionConfig } from "payload";
import { GODEKAN_RANKS, ROLE_LABELS, type UserRole } from "../lib/access/roles";

function isAdminRole(user: unknown): boolean {
  return Boolean(
    user &&
      typeof user === "object" &&
      "role" in user &&
      (user as { role?: unknown }).role === "admin",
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
  access: {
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
        create: ({ req }) => isAdminRole(req.user),
        update: ({ req }) => isAdminRole(req.user),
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
        create: ({ req }) => isAdminRole(req.user),
        update: ({ req }) => isAdminRole(req.user),
      },
      options: GODEKAN_RANKS.map((rank) => ({
        label: rank,
        value: rank,
      })),
    },
  ],
};
