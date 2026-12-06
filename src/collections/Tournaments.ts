import type { CollectionConfig } from "payload";
import { getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import {
  TOURNAMENT_FORMATS,
  TOURNAMENT_STATUSES,
} from "../lib/tournaments/rules";
import { slugifyTitle } from "../lib/validation/workRules";

export const Tournaments: CollectionConfig = {
  slug: "tournaments",
  labels: {
    singular: "Турнир",
    plural: "Турниры",
  },
  admin: {
    useAsTitle: "title",
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, originalDoc }) => {
        if (!data) return data;
        if (
          (operation === "create" || !originalDoc?.slug) &&
          !data.slug &&
          typeof data.title === "string" &&
          data.title.trim()
        ) {
          data.slug = slugifyTitle(data.title);
        }
        return data;
      },
    ],
  },
  access: {
    read: () => true,
    create: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
    update: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
    delete: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
      label: "Название турнира",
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
      name: "description",
      type: "textarea",
      label: "Описание и регламент",
    },
    {
      name: "format",
      type: "select",
      required: true,
      defaultValue: "round-robin",
      label: "Формат турнира",
      options: TOURNAMENT_FORMATS.map((format) => ({
        label: format.label,
        value: format.slug,
      })),
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "registration",
      index: true,
      label: "Статус турнира",
      options: TOURNAMENT_STATUSES.map((status) => ({
        label: status.label,
        value: status.slug,
      })),
    },
    {
      name: "teams",
      type: "array",
      label: "Команды",
      fields: [
        {
          name: "name",
          type: "text",
          required: true,
          label: "Название команды",
        },
        {
          name: "captain",
          type: "relationship",
          relationTo: "users",
          required: true,
          label: "Капитан",
        },
        {
          name: "members",
          type: "relationship",
          relationTo: "users",
          hasMany: true,
          label: "Участники команды",
        },
      ],
    },
    {
      name: "duels",
      type: "relationship",
      relationTo: "duels",
      hasMany: true,
      label: "Дуэли турнира",
    },
  ],
};
