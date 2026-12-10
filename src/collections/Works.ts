import type { Access, CollectionConfig, Where } from "payload";
import { canPublishWork, type UserRole } from "../lib/access/roles";
import { LANGUAGES } from "../lib/languages";
import { slugifyTitle, validateShortFormat } from "../lib/validation/workRules";

export const WORK_GENRES = [
  { slug: "prose", label: "Проза" },
  { slug: "poetry", label: "Поэзия" },
  { slug: "review", label: "Рецензия" },
  { slug: "short", label: "Малая форма" },
  { slug: "selection", label: "Подборка" },
] as const;

export type WorkGenre = (typeof WORK_GENRES)[number]["slug"];

export const GENRE_LABELS: Record<WorkGenre, string> = Object.fromEntries(
  WORK_GENRES.map((genre) => [genre.slug, genre.label]),
) as Record<WorkGenre, string>;

export const WORK_STATUSES = [
  { slug: "draft", label: "Черновик" },
  { slug: "pending", label: "На модерации" },
  { slug: "published", label: "Опубликовано" },
] as const;

export type WorkStatus = (typeof WORK_STATUSES)[number]["slug"];

function getUserRole(user: unknown): UserRole | null {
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

function isModeratorOrAdmin(role: UserRole | null): boolean {
  return role === "moderator" || role === "admin";
}

const canReadWorks: Access = ({ req }): boolean | Where => {
  if (!req.user) {
    return { status: { equals: "published" } };
  }

  const role = getUserRole(req.user);
  if (isModeratorOrAdmin(role)) {
    return true;
  }

  return {
    or: [
      { status: { equals: "published" } },
      { author: { equals: req.user.id } },
    ],
  };
};

const canModifyOwnOrModeratedWork: Access = ({ req }): boolean | Where => {
  if (!req.user) return false;
  const role = getUserRole(req.user);
  if (!role || !canPublishWork(role)) return false;
  if (isModeratorOrAdmin(role)) return true;

  return {
    author: { equals: req.user.id },
  };
};

export const Works: CollectionConfig = {
  slug: "works",
  labels: {
    singular: "Произведение",
    plural: "Произведения",
  },
  admin: {
    useAsTitle: "title",
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, req, originalDoc }) => {
        if (!data) return data;
        if (
          (operation === "create" || !originalDoc?.slug) &&
          !data.slug &&
          typeof data.title === "string" &&
          data.title.trim()
        ) {
          data.slug = slugifyTitle(data.title);
        }
        if (req.user && !isModeratorOrAdmin(getUserRole(req.user))) {
          if (data.status === "published") {
            data.status = "pending";
          }
          if (operation === "create") {
            data.author = req.user.id;
          } else if (operation === "update" && originalDoc?.author) {
            data.author =
              typeof originalDoc.author === "object" &&
              originalDoc.author !== null &&
              "id" in originalDoc.author
                ? originalDoc.author.id
                : originalDoc.author;
          }
        }
        return data;
      },
    ],
    beforeChange: [
      ({ data, operation, req, originalDoc }) => {
        if (!data || !req.user) return data;
        if (!isModeratorOrAdmin(getUserRole(req.user))) {
          if (operation === "create") {
            data.author = req.user.id;
          } else if (operation === "update") {
            data.author =
              originalDoc &&
              typeof originalDoc.author === "object" &&
              originalDoc.author !== null &&
              "id" in originalDoc.author
                ? originalDoc.author.id
                : (originalDoc?.author ?? req.user.id);
          }
        }
        return data;
      },
    ],
  },
  access: {
    read: canReadWorks,
    create: ({ req }) => {
      const role = getUserRole(req.user);
      return Boolean(role && canPublishWork(role));
    },
    update: canModifyOwnOrModeratedWork,
    delete: canModifyOwnOrModeratedWork,
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
      label: "Заголовок",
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
      name: "body",
      type: "textarea",
      required: true,
      label: "Текст произведения",
      validate: (value: unknown, { siblingData }) => {
        if (typeof value !== "string" || !value.trim()) {
          return "Введите текст произведения.";
        }
        if (
          siblingData &&
          typeof siblingData === "object" &&
          "genre" in siblingData &&
          (siblingData as { genre?: unknown }).genre === "short"
        ) {
          const check = validateShortFormat(value);
          if (!check.valid) {
            return "Малый формат не должен превышать 1200 символов и должен содержать хотя бы одно предложение.";
          }
        }
        return true;
      },
    },
    {
      name: "genre",
      type: "select",
      required: true,
      label: "Жанр",
      options: WORK_GENRES.map((genre) => ({
        label: genre.label,
        value: genre.slug,
      })),
    },
    {
      name: "language",
      type: "select",
      required: true,
      label: "Язык",
      options: LANGUAGES.map((lang) => ({
        label: lang.label,
        value: lang.slug,
      })),
    },
    {
      name: "author",
      type: "relationship",
      relationTo: "users",
      required: true,
      label: "Автор",
      access: {
        create: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
        update: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
      },
    },
    {
      name: "originalWork",
      type: "relationship",
      relationTo: "works",
      required: false,
      label: "Оригинал (для перевода)",
    },
    {
      name: "coverImage",
      type: "upload",
      relationTo: "media",
      required: false,
      label: "Обложка книги",
    },
    {
      name: "sourceFile",
      type: "upload",
      relationTo: "media",
      required: false,
      label: "Файл книги (PDF или Word)",
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "draft",
      label: "Статус",
      options: WORK_STATUSES.map((status) => ({
        label: status.label,
        value: status.slug,
      })),
    },
  ],
};
