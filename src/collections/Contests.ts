import type { CollectionConfig } from "payload";
import { getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import { CONTEST_GENRES, CONTEST_STAGES } from "../lib/contests/rules";
import { LANGUAGES } from "../lib/languages";
import { slugifyTitle } from "../lib/validation/workRules";

export const Contests: CollectionConfig = {
  slug: "contests",
  labels: {
    singular: "Конкурс",
    plural: "Конкурсы",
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
      label: "Название конкурса",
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
      label: "Описание и правила",
    },
    {
      name: "genre",
      type: "select",
      required: true,
      label: "Жанр",
      options: CONTEST_GENRES.map((genre) => ({
        label: genre.label,
        value: genre.slug,
      })),
    },
    {
      name: "language",
      type: "select",
      required: false,
      defaultValue: "all",
      label: "Язык конкурса",
      options: [
        { label: "Все языки", value: "all" },
        ...LANGUAGES.map((lang) => ({
          label: lang.label,
          value: lang.slug,
        })),
      ],
    },
    {
      name: "stage",
      type: "select",
      required: true,
      defaultValue: "submissions",
      index: true,
      label: "Этап конкурса",
      options: CONTEST_STAGES.map((stage) => ({
        label: stage.label,
        value: stage.slug,
      })),
    },
    {
      name: "submissionsDeadline",
      type: "date",
      label: "Дедлайн приёма работ",
    },
    {
      name: "votingDeadline",
      type: "date",
      label: "Дедлайн голосования",
    },
  ],
};
