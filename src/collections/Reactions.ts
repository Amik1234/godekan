import { APIError, type Access, type CollectionConfig, type Where } from "payload";
import { getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import { MOUNTAIN_REACTIONS } from "../lib/reactions";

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

const canDeleteReaction: Access = ({ req }): boolean | Where => {
  if (!req.user) return false;
  if (isModeratorOrAdmin(getUserRole(req.user))) return true;
  return { user: { equals: req.user.id } };
};

export const Reactions: CollectionConfig = {
  slug: "reactions",
  labels: {
    singular: "Реакция",
    plural: "Реакции",
  },
  indexes: [
    {
      fields: ["work", "user", "reactionKey"],
      unique: true,
    },
  ],
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data;

        if (operation === "create" && req.user && !isModeratorOrAdmin(getUserRole(req.user))) {
          data.user = req.user.id;
        }

        if (operation === "create" && req.payload) {
          const workId = extractId(data.work);
          const userId = extractId(data.user);
          const reactionKey = data.reactionKey;

          if (workId !== null && userId !== null && typeof reactionKey === "string") {
            const existing = await req.payload.find({
              collection: "reactions",
              where: {
                and: [
                  { work: { equals: workId } },
                  { user: { equals: userId } },
                  { reactionKey: { equals: reactionKey } },
                ],
              },
              limit: 1,
              depth: 0,
              overrideAccess: true,
            });

            if (existing.totalDocs > 0) {
              throw new APIError(
                "Вы уже оставили такую реакцию на это произведение.",
                409,
              );
            }
          }
        }

        return data;
      },
    ],
  },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
    delete: canDeleteReaction,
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
      name: "user",
      type: "relationship",
      relationTo: "users",
      required: true,
      index: true,
      label: "Пользователь",
    },
    {
      name: "reactionKey",
      type: "select",
      required: true,
      index: true,
      label: "Реакция",
      options: MOUNTAIN_REACTIONS.map((reaction) => ({
        label: reaction.label,
        value: reaction.key,
      })),
    },
  ],
};
