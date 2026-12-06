import { APIError, type Access, type CollectionConfig, type Where } from "payload";
import { canPublishWork, getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import {
  extractRelationId,
  isContestStage,
  maskBlindEntry,
  type ContestStage,
} from "../lib/contests/rules";
import { LANGUAGES } from "../lib/languages";

const canModifyOwnOrModeratedEntry: Access = ({ req }): boolean | Where => {
  if (!req.user) return false;
  const role = getUserRole(req.user);
  if (!role || !canPublishWork(role)) return false;
  if (isModeratorOrAdmin(role)) return true;

  return {
    author: { equals: req.user.id },
  };
};

export const ContestEntries: CollectionConfig = {
  slug: "contest-entries",
  labels: {
    singular: "Конкурсная работа",
    plural: "Конкурсные работы",
  },
  admin: {
    useAsTitle: "title",
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req, originalDoc }) => {
        if (!data) return data;
        const role = getUserRole(req.user);
        const isModerator = isModeratorOrAdmin(role);

        if (req.user && !isModerator) {
          if (operation === "create") {
            data.author = req.user.id;
          } else if (operation === "update" && originalDoc?.author) {
            data.author = extractRelationId(originalDoc.author) ?? req.user.id;
          }
        }

        if (!isModerator && req.payload && (operation === "create" || operation === "update")) {
          const contestId =
            operation === "create"
              ? extractRelationId(data.contest)
              : extractRelationId(originalDoc?.contest ?? data.contest);

          if (contestId === null) {
            throw new APIError("Не указан конкурс.", 400);
          }

          const contest = await req.payload.findByID({
            collection: "contests",
            id: contestId,
            depth: 0,
            overrideAccess: true,
          });

          if (!contest) {
            throw new APIError("Конкурс не найден.", 404);
          }

          if (contest.stage !== "submissions") {
            throw new APIError(
              "Подача и редактирование работ доступны только на этапе приёма работ.",
              403,
            );
          }

          if (operation === "update" && originalDoc?.contest) {
            data.contest = extractRelationId(originalDoc.contest) ?? contestId;
          }
        }

        return data;
      },
    ],
    afterRead: [
      async ({ doc, req, overrideAccess }) => {
        if (!doc || overrideAccess) {
          return doc;
        }

        const isModerator = isModeratorOrAdmin(getUserRole(req.user));
        if (isModerator) {
          return doc;
        }

        let stage: ContestStage = "submissions";
        if (doc.contest && typeof doc.contest === "object" && "stage" in doc.contest) {
          const rawStage = (doc.contest as { stage?: unknown }).stage;
          if (isContestStage(rawStage)) {
            stage = rawStage;
          }
        } else {
          const contestId = extractRelationId(doc.contest);
          if (contestId !== null && req.payload) {
            try {
              const contest = await req.payload.findByID({
                collection: "contests",
                id: contestId,
                depth: 0,
                overrideAccess: true,
              });
              if (contest && isContestStage(contest.stage)) {
                stage = contest.stage;
              }
            } catch {
              stage = "submissions";
            }
          }
        }

        return maskBlindEntry(doc, stage, false);
      },
    ],
  },
  access: {
    read: () => true,
    create: ({ req }) => {
      const role = getUserRole(req.user);
      return Boolean(role && canPublishWork(role));
    },
    update: canModifyOwnOrModeratedEntry,
    delete: canModifyOwnOrModeratedEntry,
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
      name: "title",
      type: "text",
      required: true,
      label: "Название работы",
    },
    {
      name: "body",
      type: "textarea",
      required: true,
      label: "Текст работы",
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
  ],
};
