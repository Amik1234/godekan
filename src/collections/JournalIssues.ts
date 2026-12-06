import type { Access, CollectionConfig, Where } from "payload";
import { getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import { slugifyTitle } from "../lib/validation/workRules";

const canReadJournalIssues: Access = ({ req }): boolean | Where => {
  if (isModeratorOrAdmin(getUserRole(req.user))) {
    return true;
  }
  return {
    status: { equals: "published" },
  };
};

export const JournalIssues: CollectionConfig = {
  slug: "journal-issues",
  labels: {
    singular: "Выпуск журнала",
    plural: "Выпуски журнала",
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
    read: canReadJournalIssues,
    create: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
    update: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
    delete: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
      label: "Название выпуска",
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      label: "Адрес (slug)",
    },
    {
      name: "issueNumber",
      type: "number",
      required: true,
      min: 1,
      label: "Номер выпуска",
    },
    {
      name: "publishedAt",
      type: "date",
      label: "Дата публикации",
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "draft",
      index: true,
      label: "Статус",
      options: [
        { label: "Черновик", value: "draft" },
        { label: "Опубликован", value: "published" },
      ],
    },
    {
      name: "editorialNote",
      type: "textarea",
      label: "Слово редакции",
    },
    {
      name: "works",
      type: "relationship",
      relationTo: "works",
      hasMany: true,
      label: "Произведения выпуска",
    },
  ],
};
