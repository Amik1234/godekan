import { APIError, type CollectionConfig } from "payload";
import { getUserRole, isModeratorOrAdmin } from "../lib/access/roles";
import { extractRelationId } from "../lib/contests/rules";
import {
  canAcceptDuel,
  DUEL_GENRES,
  DUEL_STATUSES,
  type DuelStatus,
  isDuelStatus,
  isSubmissionExpired,
} from "../lib/duels/rules";
import { LANGUAGES } from "../lib/languages";

export const Duels: CollectionConfig = {
  slug: "duels",
  labels: {
    singular: "Дуэль",
    plural: "Дуэли",
  },
  admin: {
    useAsTitle: "title",
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, originalDoc, req }) => {
        if (!data) return data;

        const isModerator = isModeratorOrAdmin(getUserRole(req.user));

        if (operation === "create" && req.user && !isModerator) {
          data.challenger = req.user.id;
          data.status = "open";
          data.opponent = null;
          data.winner = null;
          data.opponentText = undefined;
          data.topicAgreedByOpponent = false;
        }

        if (operation === "update" && req.user && originalDoc && !isModerator) {
          const userId = String(req.user.id);
          const challengerId = String(
            extractRelationId(originalDoc.challenger) ?? "",
          );
          const opponentId = String(
            extractRelationId(originalDoc.opponent) ?? "",
          );
          const currentStatus: DuelStatus = isDuelStatus(originalDoc.status)
            ? originalDoc.status
            : "open";

          const isChallenger = userId === challengerId;
          const isOpponent = Boolean(opponentId) && userId === opponentId;

          if (!isChallenger && !isOpponent) {
            if (
              !canAcceptDuel({
                challengerId,
                userId,
                status: currentStatus,
              })
            ) {
              throw new APIError("У вас нет прав на изменение этой дуэли.", 403);
            }

            data.opponent = req.user.id;
            data.status = "writing";
            data.topicAgreedByOpponent = false;
            data.title = originalDoc.title;
            data.topic = originalDoc.topic;
            data.language = originalDoc.language;
            data.genre = originalDoc.genre;
            data.submissionDeadline = originalDoc.submissionDeadline;
            data.votingDeadline = originalDoc.votingDeadline;
            data.topicAgreedByChallenger = Boolean(
              originalDoc.topicAgreedByChallenger,
            );
            data.challenger = originalDoc.challenger;
            data.winner = originalDoc.winner ?? null;
            data.challengerText = originalDoc.challengerText;
            data.opponentText = originalDoc.opponentText;
            return data;
          }

          // Participants cannot reassign challenger, opponent, winner, or setup metadata after creation.
          data.challenger = originalDoc.challenger;
          data.opponent = originalDoc.opponent ?? null;
          data.winner = originalDoc.winner ?? null;
          data.title = originalDoc.title;
          data.genre = originalDoc.genre;
          data.language = originalDoc.language;
          data.submissionDeadline = originalDoc.submissionDeadline;
          data.votingDeadline = originalDoc.votingDeadline;
          if (currentStatus !== "writing") {
            data.topic = originalDoc.topic;
          }

          if (
            data.status !== undefined &&
            data.status !== currentStatus &&
            !(
              isChallenger &&
              currentStatus === "open" &&
              data.status === "cancelled"
            )
          ) {
            throw new APIError(
              "Недопустимое изменение статуса дуэли.",
              403,
            );
          }

          const topicChanged =
            typeof data.topic === "string" && data.topic !== originalDoc.topic;

          if (isChallenger) {
            data.topicAgreedByOpponent = topicChanged
              ? false
              : Boolean(originalDoc.topicAgreedByOpponent);
            data.opponentText = originalDoc.opponentText;
          } else {
            data.topicAgreedByChallenger = topicChanged
              ? false
              : Boolean(originalDoc.topicAgreedByChallenger);
            data.challengerText = originalDoc.challengerText;
          }

          const submittingOwnText =
            (isChallenger &&
              data.challengerText !== undefined &&
              data.challengerText !== originalDoc.challengerText) ||
            (isOpponent &&
              data.opponentText !== undefined &&
              data.opponentText !== originalDoc.opponentText);

          if (submittingOwnText) {
            if (currentStatus !== "writing") {
              throw new APIError(
                "Подача текста возможна только на этапе написания.",
                403,
              );
            }
            if (
              originalDoc.submissionDeadline &&
              isSubmissionExpired(
                String(originalDoc.submissionDeadline),
                new Date().toISOString(),
              )
            ) {
              throw new APIError("Срок подачи текста на дуэль истёк.", 403);
            }
          }
        }

        return data;
      },
    ],
    afterRead: [
      ({ doc, req }) => {
        if (!doc || req.context?.internal) {
          return doc;
        }
        const status = isDuelStatus(doc.status) ? doc.status : "open";
        if (status !== "open" && status !== "writing") {
          return doc;
        }
        if (isModeratorOrAdmin(getUserRole(req.user))) {
          return doc;
        }

        const viewerId = req.user ? String(req.user.id) : "";
        const challengerId = String(extractRelationId(doc.challenger) ?? "");
        const opponentId = String(extractRelationId(doc.opponent) ?? "");
        const hasChallengerText =
          typeof doc.challengerText === "string" && doc.challengerText.trim().length > 0;
        const hasOpponentText =
          typeof doc.opponentText === "string" && doc.opponentText.trim().length > 0;

        return {
          ...doc,
          hasChallengerText,
          hasOpponentText,
          challengerText: viewerId && viewerId === challengerId ? doc.challengerText : "",
          opponentText: viewerId && viewerId === opponentId ? doc.opponentText : "",
        };
      },
    ],
  },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => isModeratorOrAdmin(getUserRole(req.user)),
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
      label: "Название дуэли",
    },
    {
      name: "topic",
      type: "textarea",
      label: "Тема дуэли",
    },
    {
      name: "topicAgreedByChallenger",
      type: "checkbox",
      defaultValue: false,
      label: "Тема согласована инициатором",
    },
    {
      name: "topicAgreedByOpponent",
      type: "checkbox",
      defaultValue: false,
      label: "Тема согласована соперником",
    },
    {
      name: "language",
      type: "select",
      required: true,
      defaultValue: "russian",
      label: "Язык",
      options: LANGUAGES.map((lang) => ({
        label: lang.label,
        value: lang.slug,
      })),
    },
    {
      name: "genre",
      type: "select",
      required: true,
      label: "Жанр",
      options: DUEL_GENRES.map((genre) => ({
        label: genre.label,
        value: genre.slug,
      })),
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "open",
      index: true,
      label: "Статус",
      options: DUEL_STATUSES.map((status) => ({
        label: status.label,
        value: status.slug,
      })),
    },
    {
      name: "challenger",
      type: "relationship",
      relationTo: "users",
      required: true,
      index: true,
      label: "Инициатор",
    },
    {
      name: "opponent",
      type: "relationship",
      relationTo: "users",
      required: false,
      index: true,
      label: "Соперник",
    },
    {
      name: "submissionDeadline",
      type: "date",
      label: "Дедлайн подачи текстов",
    },
    {
      name: "votingDeadline",
      type: "date",
      label: "Дедлайн голосования",
    },
    {
      name: "challengerText",
      type: "textarea",
      label: "Текст инициатора",
    },
    {
      name: "opponentText",
      type: "textarea",
      label: "Текст соперника",
    },
    {
      name: "winner",
      type: "select",
      required: false,
      label: "Победитель",
      options: [
        { label: "Инициатор", value: "challenger" },
        { label: "Соперник", value: "opponent" },
        { label: "Ничья", value: "draw" },
      ],
    },
  ],
};
