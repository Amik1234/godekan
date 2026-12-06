import { APIError, type CollectionConfig } from "payload";
import { getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import { extractRelationId } from "../lib/contests/rules";
import { canVoteInDuel, isDuelStatus } from "../lib/duels/rules";

export const DuelVotes: CollectionConfig = {
  slug: "duel-votes",
  labels: {
    singular: "Голос в дуэли",
    plural: "Голоса в дуэлях",
  },
  indexes: [
    {
      fields: ["duel", "voter"],
      unique: true,
    },
  ],
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data;

        const isModerator = isModeratorOrAdmin(getUserRole(req.user));
        if (operation === "create" && req.user && !isModerator) {
          data.voter = req.user.id;
        }

        if (operation === "create" && req.payload) {
          const duelId = extractRelationId(data.duel);
          const voterId = extractRelationId(data.voter);

          if (duelId === null || voterId === null) {
            throw new APIError("Не указана дуэль или голосующий.", 400);
          }

          const duel = await req.payload.findByID({
            collection: "duels",
            id: duelId,
            depth: 0,
            overrideAccess: true,
          });

          if (!duel || !isDuelStatus(duel.status)) {
            throw new APIError("Дуэль не найдена.", 404);
          }

          if (!isModerator) {
            const challengerId = String(
              extractRelationId(duel.challenger) ?? "",
            );
            const opponentId = String(extractRelationId(duel.opponent) ?? "");
            if (
              !canVoteInDuel({
                userId: String(voterId),
                challengerId,
                opponentId,
                status: duel.status,
              })
            ) {
              throw new APIError(
                "Голосование недоступно или вы являетесь участником этой дуэли.",
                403,
              );
            }
          }

          const existing = await req.payload.find({
            collection: "duel-votes",
            where: {
              and: [
                { duel: { equals: duelId } },
                { voter: { equals: voterId } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });

          if (existing.totalDocs > 0) {
            throw new APIError("Вы уже проголосовали в этой дуэли.", 409);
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
    delete: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
  },
  fields: [
    {
      name: "duel",
      type: "relationship",
      relationTo: "duels",
      required: true,
      index: true,
      label: "Дуэль",
    },
    {
      name: "voter",
      type: "relationship",
      relationTo: "users",
      required: true,
      index: true,
      label: "Голосующий",
    },
    {
      name: "side",
      type: "select",
      required: true,
      label: "Выбор",
      options: [
        { label: "За инициатора", value: "challenger" },
        { label: "За соперника", value: "opponent" },
      ],
    },
  ],
};
