import { APIError, type Access, type CollectionConfig, type Where } from "payload";
import {
  canModerateComment,
  getUserRole,
  isModeratorOrAdmin,
} from "../lib/access/roles";
import { validateCommentDepth } from "../lib/reactions";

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

const canReadComments: Access = async ({
  req,
}): Promise<boolean | Where> => {
  const role = getUserRole(req.user);
  if (isModeratorOrAdmin(role)) {
    return true;
  }

  if (!req.payload) {
    return false;
  }

  try {
    const [publishedWorks, authoredWorks] = await Promise.all([
      req.payload.find({
        collection: "works",
        where: { status: { equals: "published" } },
        limit: 1000,
        depth: 0,
        overrideAccess: true,
      }),
      req.user
        ? req.payload.find({
            collection: "works",
            where: { author: { equals: req.user.id } },
            limit: 500,
            depth: 0,
            overrideAccess: true,
          })
        : Promise.resolve({ docs: [] }),
    ]);

    const publishedWorkIds = publishedWorks.docs.map((doc) => doc.id);
    const authoredWorkIds = authoredWorks.docs.map((doc) => doc.id);

    const conditions: Where[] = [];
    if (publishedWorkIds.length > 0) {
      conditions.push({
        and: [
          { isHidden: { not_equals: true } },
          { work: { in: publishedWorkIds } },
        ],
      });
    }
    if (authoredWorkIds.length > 0) {
      conditions.push({ work: { in: authoredWorkIds } });
    }

    if (conditions.length === 0) {
      return false;
    }
    return conditions.length === 1 ? conditions[0] : { or: conditions };
  } catch {
    return false;
  }
};

const canUpdateComment: Access = async ({ req, id }): Promise<boolean> => {
  if (!req.user) return false;
  const role = getUserRole(req.user);
  if (!role) return false;
  if (isModeratorOrAdmin(role)) return true;

  if (!id || !req.payload) {
    return false;
  }

  try {
    const comment = await req.payload.findByID({
      collection: "comments",
      id,
      depth: 1,
      overrideAccess: true,
    });

    const workDoc = comment.work;
    const workAuthorId =
      workDoc && typeof workDoc === "object" && "author" in workDoc
        ? extractId((workDoc as { author?: unknown }).author)
        : null;

    const isWorkAuthor =
      workAuthorId !== null && String(workAuthorId) === String(req.user.id);
    return canModerateComment(role, isWorkAuthor, "hide");
  } catch {
    return false;
  }
};

const canDeleteComment: Access = ({ req }): boolean => {
  if (!req.user) return false;
  const role = getUserRole(req.user);
  if (!role) return false;
  return canModerateComment(role, false, "delete");
};

export const Comments: CollectionConfig = {
  slug: "comments",
  labels: {
    singular: "Комментарий",
    plural: "Комментарии",
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req, originalDoc }) => {
        if (!data) return data;

        const role = getUserRole(req.user);
        if (req.user && !isModeratorOrAdmin(role)) {
          if (operation === "create") {
            data.author = req.user.id;
            data.isHidden = false;
          } else if (operation === "update" && originalDoc) {
            data.author = extractId(originalDoc.author) ?? req.user.id;
            data.work = extractId(originalDoc.work);
            data.parent = extractId(originalDoc.parent) ?? undefined;
            if (typeof originalDoc.body === "string") {
              data.body = originalDoc.body;
            }
          }
        }

        if (operation === "create" && data.parent && req.payload) {
          const parentId = extractId(data.parent);
          if (parentId === null) {
            throw new APIError("Некорректный родительский комментарий.", 400);
          }

          const parentDoc = await req.payload.findByID({
            collection: "comments",
            id: parentId,
            depth: 0,
            overrideAccess: true,
          });

          if (!parentDoc) {
            throw new APIError("Родительский комментарий не найден.", 404);
          }

          const parentHasParent = Boolean(extractId(parentDoc.parent));
          if (!validateCommentDepth(parentHasParent)) {
            throw new APIError(
              "Отвечать можно только на комментарии первого уровня (максимум 2 уровня).",
              400,
            );
          }

          const workId = extractId(data.work);
          const parentWorkId = extractId(parentDoc.work);
          if (
            workId !== null &&
            parentWorkId !== null &&
            String(workId) !== String(parentWorkId)
          ) {
            throw new APIError(
              "Родительский комментарий относится к другому произведению.",
              400,
            );
          }
        }

        return data;
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        if (!req.payload || !id) return;
        await req.payload.delete({
          collection: "comments",
          where: { parent: { equals: id } },
          req,
          overrideAccess: true,
        });
      },
    ],
  },
  access: {
    read: canReadComments,
    create: ({ req }) => Boolean(req.user),
    update: canUpdateComment,
    delete: canDeleteComment,
  },
  fields: [
    {
      name: "work",
      type: "relationship",
      relationTo: "works",
      required: true,
      index: true,
      label: "Произведение",
    },
    {
      name: "author",
      type: "relationship",
      relationTo: "users",
      required: true,
      index: true,
      label: "Автор",
    },
    {
      name: "parent",
      type: "relationship",
      relationTo: "comments",
      required: false,
      index: true,
      label: "Ответ на комментарий",
    },
    {
      name: "body",
      type: "textarea",
      required: true,
      label: "Текст комментария",
      validate: (value: unknown) => {
        if (typeof value !== "string" || !value.trim()) {
          return "Введите текст комментария.";
        }
        if (value.trim().length > 2000) {
          return "Комментарий не должен превышать 2000 символов.";
        }
        return true;
      },
    },
    {
      name: "isHidden",
      type: "checkbox",
      defaultValue: false,
      label: "Скрыт",
    },
  ],
};
