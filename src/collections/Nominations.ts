import type { CollectionConfig } from "payload";
import { getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import { slugifyTitle } from "../lib/validation/workRules";

export const Nominations: CollectionConfig = {
  slug: "nominations",
  labels: {
    singular: "Номинация",
    plural: "Номинации",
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
          const yearSuffix = typeof data.year === "number" ? `-${data.year}` : "";
          data.slug = `${slugifyTitle(data.title)}${yearSuffix}`;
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
      name: "year",
      type: "number",
      required: true,
      min: 2020,
      max: 2100,
      index: true,
      label: "Год",
    },
    {
      name: "title",
      type: "text",
      required: true,
      label: "Название номинации",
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
      name: "description",
      type: "textarea",
      label: "Описание",
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "open",
      label: "Статус",
      options: [
        { label: "Идёт отбор", value: "open" },
        { label: "Итоги подведены", value: "closed" },
      ],
    },
    {
      name: "nominees",
      type: "array",
      label: "Номинанты и лауреаты",
      fields: [
        {
          name: "author",
          type: "relationship",
          relationTo: "users",
          required: true,
          label: "Автор",
        },
        {
          name: "work",
          type: "relationship",
          relationTo: "works",
          required: false,
          label: "Произведение",
        },
        {
          name: "isWinner",
          type: "checkbox",
          defaultValue: false,
          label: "Лауреат (победитель)",
        },
        {
          name: "citation",
          type: "text",
          label: "Формулировка жюри",
        },
      ],
    },
  ],
};
