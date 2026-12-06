import { APIError, type Access, type CollectionConfig, type Where } from "payload";
import { getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import {
  canCastContestVote,
  extractRelationId,
  isContestStage,
} from "../lib/contests/rules";

const canReadContestVotes: Access = async ({ req }): Promise<boolean | Where> => {
  if (isModeratorOrAdmin(getUserRole(req.user))) {
    return true;
  }

  let finishedContestIds: Array<string | number> = [];
  if (req.payload) {
    try {
      const finishedContests = await req.payload.find({
        collection: "contests",
        where: { stage: { equals: "finished" } },
        limit: 1000,
        depth: 0,
        overrideAccess: true,
      });
      finishedContestIds = finishedContests.docs.map((doc) => doc.id);
    } catch {
      finishedContestIds = [];
    }
  }

  const conditions: Where[] = [];
  if (req.user) {
    conditions.push({ voter: { equals: req.user.id } });
  }
  if (finishedContestIds.length > 0) {
    conditions.push({ contest: { in: finishedContestIds } });
  }

  if (conditions.length === 0) {
    return false;
  }
  return conditions.length === 1 ? conditions[0] : { or: conditions };
};

export const ContestVotes: CollectionConfig = {
  slug: "contest-votes",
  labels: {
    singular: "Голос в конкурсе",
    plural: "Голоса в конкурсах",
  },
  indexes: [
    {
      fields: ["entry", "voter"],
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
          const entryId = extractRelationId(data.entry);
          const voterId = extractRelationId(data.voter);

          if (entryId === null || voterId === null) {
            throw new APIError("Не указана конкурсная работа или голосующий.", 400);
          }

          const entry = await req.payload.findByID({
            collection: "contest-entries",
            id: entryId,
            depth: 0,
            overrideAccess: true,
          });

          if (!entry) {
            throw new APIError("Конкурсная работа не найдена.", 404);
          }

          const contestId = extractRelationId(entry.contest);
          if (contestId === null) {
            throw new APIError("У работы не указан конкурс.", 400);
          }
          data.contest = contestId;

          const contest = await req.payload.findByID({
            collection: "contests",
            id: contestId,
            depth: 0,
            overrideAccess: true,
          });

          if (!contest || !isContestStage(contest.stage)) {
            throw new APIError("Конкурс не найден.", 404);
          }

          const entryAuthorId = extractRelationId(entry.author);
          if (!isModerator) {
            if (contest.stage !== "voting") {
              throw new APIError("Голосование по этому конкурсу сейчас закрыто.", 403);
            }
            if (
              !canCastContestVote({
                userId: String(voterId),
                entryAuthorId: entryAuthorId !== null ? String(entryAuthorId) : "",
                stage: contest.stage,
              })
            ) {
              throw new APIError("Нельзя голосовать за собственную работу.", 403);
            }
          }

          const existing = await req.payload.find({
            collection: "contest-votes",
            where: {
              and: [
                { entry: { equals: entryId } },
                { voter: { equals: voterId } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          });

          if (existing.totalDocs > 0) {
            throw new APIError("Вы уже проголосовали за эту работу.", 409);
          }
        }

        return data;
      },
    ],
  },
  access: {
    read: canReadContestVotes,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
    delete: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
  },
  fields: [
    {
      name: "contest",
      type: "relationship",
      relationTo: "contests",
      required: true,
      index: true,
      label: "Конкурс",
    },
    {
      name: "entry",
      type: "relationship",
      relationTo: "contest-entries",
      required: true,
      index: true,
      label: "Конкурсная работа",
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
      name: "score",
      type: "number",
      required: true,
      min: 1,
      max: 10,
      label: "Оценка (1–10)",
    },
    {
      name: "reviewText",
      type: "textarea",
      required: false,
      label: "Отзыв",
    },
  ],
};
