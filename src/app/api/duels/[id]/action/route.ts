import { NextResponse } from "next/server";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { extractRelationId } from "@/lib/contests/rules";
import {
  canAcceptDuel,
  isDuelStatus,
  isSubmissionExpired,
  type DuelStatus,
} from "@/lib/duels/rules";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function getErrorStatus(error: unknown): number {
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number" && status >= 400 && status < 600) {
      return status;
    }
  }
  return 500;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (getErrorStatus(error) >= 500) {
    return fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export async function PATCH(req: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = await getPayload({ config: configPromise });
  const { user } = await payload.auth({ headers: req.headers });

  if (!user) {
    return NextResponse.json(
      { error: "Войдите, чтобы участвовать в дуэли." },
      { status: 401 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Некорректный формат запроса." },
      { status: 400 },
    );
  }

  const record =
    rawBody && typeof rawBody === "object"
      ? (rawBody as Record<string, unknown>)
      : {};
  const action = typeof record.action === "string" ? record.action.trim() : "";

  let duel: Record<string, unknown>;
  try {
    const found = await payload.findByID({
      collection: "duels",
      id,
      depth: 0,
      overrideAccess: false,
      user,
    });
    duel = found as unknown as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Дуэль не найдена." }, { status: 404 });
  }

  const userId = String(user.id);
  const challengerId = String(extractRelationId(duel.challenger) ?? "");
  const opponentId = String(extractRelationId(duel.opponent) ?? "");
  const status: DuelStatus = isDuelStatus(duel.status) ? duel.status : "open";
  const isChallenger = userId === challengerId;
  const isOpponent = Boolean(opponentId) && userId === opponentId;

  let updateData: Record<string, unknown>;

  if (action === "accept") {
    if (!canAcceptDuel({ challengerId, userId, status })) {
      return NextResponse.json(
        { error: "Эту дуэль нельзя принять." },
        { status: 403 },
      );
    }
    updateData = {
      opponent: user.id,
      status: "writing",
    };
  } else if (action === "propose_topic") {
    if (!isChallenger && !isOpponent) {
      return NextResponse.json(
        { error: "Предлагать тему могут только участники дуэли." },
        { status: 403 },
      );
    }
    if (status !== "open" && status !== "writing") {
      return NextResponse.json(
        { error: "Тему можно менять только до начала голосования." },
        { status: 403 },
      );
    }
    const topic = typeof record.topic === "string" ? record.topic.trim() : "";
    if (!topic) {
      return NextResponse.json(
        { error: "Введите текст темы дуэли." },
        { status: 400 },
      );
    }
    updateData = {
      topic,
      topicAgreedByChallenger: isChallenger,
      topicAgreedByOpponent: isOpponent,
    };
  } else if (action === "agree_topic") {
    if (!isChallenger && !isOpponent) {
      return NextResponse.json(
        { error: "Согласовать тему могут только участники дуэли." },
        { status: 403 },
      );
    }
    if (status !== "writing") {
      return NextResponse.json(
        { error: "Согласование темы доступно только на этапе написания." },
        { status: 403 },
      );
    }
    const existingTopic =
      typeof duel.topic === "string" ? duel.topic.trim() : "";
    if (!existingTopic) {
      return NextResponse.json(
        { error: "Сначала предложите тему дуэли." },
        { status: 400 },
      );
    }
    updateData = isChallenger
      ? { topicAgreedByChallenger: true }
      : { topicAgreedByOpponent: true };
  } else if (action === "submit_text") {
    if (!isChallenger && !isOpponent) {
      return NextResponse.json(
        { error: "Сдавать текст могут только участники дуэли." },
        { status: 403 },
      );
    }
    if (status !== "writing") {
      return NextResponse.json(
        { error: "Подача текста возможна только на этапе написания." },
        { status: 403 },
      );
    }
    if (
      typeof duel.submissionDeadline === "string" &&
      isSubmissionExpired(duel.submissionDeadline, new Date().toISOString())
    ) {
      return NextResponse.json(
        { error: "Срок подачи текста на дуэль истёк." },
        { status: 403 },
      );
    }
    const text = typeof record.text === "string" ? record.text.trim() : "";
    if (!text) {
      return NextResponse.json(
        { error: "Введите текст для дуэли." },
        { status: 400 },
      );
    }
    updateData = isChallenger ? { challengerText: text } : { opponentText: text };
  } else if (action === "cancel") {
    if (!isChallenger || status !== "open") {
      return NextResponse.json(
        { error: "Отменить можно только открытый вызов инициатора." },
        { status: 403 },
      );
    }
    updateData = { status: "cancelled" };
  } else {
    return NextResponse.json(
      { error: "Неизвестное действие для дуэли." },
      { status: 400 },
    );
  }

  try {
    const updated = await payload.update({
      collection: "duels",
      id,
      data: updateData,
      overrideAccess: false,
      user,
    });

    return NextResponse.json({ duel: updated });
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Не удалось обновить дуэль.") },
      { status: getErrorStatus(error) },
    );
  }
}
