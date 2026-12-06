import {
  APIError,
  type Access,
  type CollectionConfig,
  type Where,
} from "payload";
import {
  canPublishWork,
  getUserRole,
  isModeratorOrAdmin,
} from "../lib/access/roles";
import { slugifyTitle } from "../lib/validation/workRules";

export const POST_TYPES = [
  { slug: "blog", label: "Блог автора" },
  { slug: "news", label: "Новость клуба" },
  { slug: "guide", label: "Памятка автору" },
] as const;

export type PostType = (typeof POST_TYPES)[number]["slug"];

export const POST_STATUSES = [
  { slug: "draft", label: "Черновик" },
  { slug: "published", label: "Опубликовано" },
] as const;

export type PostStatus = (typeof POST_STATUSES)[number]["slug"];

function extractId(value: unknown): string | number | null {
  if (typeof value === "string" || typeof value === "number") {
    return value;
  }
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string" || typeof id === "number") {
      return id;
    }
  }
  return null;
}

const canReadPosts: Access = ({ req }): boolean | Where => {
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

const canModifyOwnBlogOrModeratedPost: Access = ({ req }): boolean | Where => {
  if (!req.user) return false;
  const role = getUserRole(req.user);
  if (!role || !canPublishWork(role)) return false;
  if (isModeratorOrAdmin(role)) return true;

  return {
    and: [
      { author: { equals: req.user.id } },
      { type: { equals: "blog" } },
    ],
  };
};

export const Posts: CollectionConfig = {
  slug: "posts",
  labels: {
    singular: "Запись",
    plural: "Записи",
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

        const role = getUserRole(req.user);
        if (req.user && !isModeratorOrAdmin(role)) {
          if (operation === "create") {
            data.author = req.user.id;
            if (data.type && data.type !== "blog") {
              throw new APIError(
                "Только модераторы и администраторы могут публиковать новости и памятки.",
                403,
              );
            }
            data.type = "blog";
          } else if (operation === "update") {
            const origAuthorId = extractId(originalDoc?.author);
            if (origAuthorId !== null) {
              data.author = origAuthorId;
            }
            const nextType = data.type ?? originalDoc?.type;
            if (nextType && nextType !== "blog") {
              throw new APIError(
                "Только модераторы и администраторы могут редактировать новости и памятки.",
                403,
              );
            }
          }
        }

        return data;
      },
    ],
    beforeChange: [
      ({ data, operation, req, originalDoc }) => {
        if (!data) return data;

        const role = getUserRole(req.user);
        if (req.user && !isModeratorOrAdmin(role)) {
          if (operation === "create") {
            data.author = req.user.id;
            if (data.type && data.type !== "blog") {
              throw new APIError(
                "Только модераторы и администраторы могут публиковать новости и памятки.",
                403,
              );
            }
            data.type = "blog";
          } else if (operation === "update") {
            const origAuthorId = extractId(originalDoc?.author);
            data.author = origAuthorId ?? req.user.id;
            const nextType = data.type ?? originalDoc?.type;
            if (nextType && nextType !== "blog") {
              throw new APIError(
                "Только модераторы и администраторы могут редактировать новости и памятки.",
                403,
              );
            }
          }
        }

        if (
          data.status === "published" &&
          !data.publishedAt &&
          !originalDoc?.publishedAt
        ) {
          data.publishedAt = new Date().toISOString();
        }

        return data;
      },
    ],
  },
  access: {
    read: canReadPosts,
    create: ({ req, data }) => {
      const role = getUserRole(req.user);
      if (!role || !canPublishWork(role)) return false;
      if (isModeratorOrAdmin(role)) return true;
      const postType =
        data && typeof data === "object" && "type" in data
          ? (data as { type?: unknown }).type
          : undefined;
      return !postType || postType === "blog";
    },
    update: canModifyOwnBlogOrModeratedPost,
    delete: canModifyOwnBlogOrModeratedPost,
  },
  fields: [
    {
      name: "type",
      type: "select",
      required: true,
      defaultValue: "blog",
      label: "Тип записи",
      options: POST_TYPES.map((item) => ({
        label: item.label,
        value: item.slug,
      })),
    },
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
      label: "Текст",
    },
    {
      name: "author",
      type: "relationship",
      relationTo: "users",
      required: true,
      label: "Автор",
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
      label: "Статус",
      options: POST_STATUSES.map((item) => ({
        label: item.label,
        value: item.slug,
      })),
    },
  ],
};
