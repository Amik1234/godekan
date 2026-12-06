import { NextResponse } from "next/server";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import {
  canCastContestVote,
  extractRelationId,
  isContestStage,
} from "@/lib/contests/rules";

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

export async function POST(req: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = await getPayload({ config: configPromise });
  const { user } = await payload.auth({ headers: req.headers });

  if (!user) {
    return NextResponse.json(
      { error: "Войдите, чтобы проголосовать." },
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

  const rawEntryId = record.entryId;
  const entryId =
    typeof rawEntryId === "string" || typeof rawEntryId === "number"
      ? rawEntryId
      : null;

  const rawScore =
    typeof record.score === "number"
      ? record.score
      : typeof record.score === "string" && record.score.trim()
        ? Number(record.score)
        : NaN;

  const reviewText =
    typeof record.reviewText === "string" ? record.reviewText.trim() : "";

  if (entryId === null || String(entryId).trim() === "") {
    return NextResponse.json(
      { error: "Не указана конкурсная работа." },
      { status: 400 },
    );
  }

  if (!Number.isInteger(rawScore) || rawScore < 1 || rawScore > 10) {
    return NextResponse.json(
      { error: "Оценка должна быть целым числом от 1 до 10." },
      { status: 400 },
    );
  }

  let contest: { id: string | number; stage?: unknown };
  try {
    contest = await payload.findByID({
      collection: "contests",
      id,
      depth: 0,
      overrideAccess: false,
      user,
    });
  } catch {
    return NextResponse.json(
      { error: "Конкурс не найден." },
      { status: 404 },
    );
  }

  const stage = isContestStage(contest.stage) ? contest.stage : "submissions";
  if (stage !== "voting") {
    return NextResponse.json(
      { error: "Голосование по этому конкурсу сейчас закрыто." },
      { status: 403 },
    );
  }

  let entry: { id: string | number; contest?: unknown; author?: unknown };
  try {
    entry = await payload.findByID({
      collection: "contest-entries",
      id: entryId,
      depth: 0,
      overrideAccess: false,
      user,
    });
  } catch {
    return NextResponse.json(
      { error: "Конкурсная работа не найдена." },
      { status: 404 },
    );
  }

  const entryContestId = extractRelationId(entry.contest);
  if (entryContestId === null || String(entryContestId) !== String(contest.id)) {
    return NextResponse.json(
      { error: "Эта работа относится к другому конкурсу." },
      { status: 400 },
    );
  }

  const entryAuthorId = extractRelationId(entry.author);
  if (
    entryAuthorId !== null &&
    !canCastContestVote({
      userId: String(user.id),
      entryAuthorId: String(entryAuthorId),
      stage,
    })
  ) {
    return NextResponse.json(
      { error: "Нельзя голосовать за собственную работу." },
      { status: 403 },
    );
  }

  try {
    const created = await payload.create({
      collection: "contest-votes",
      data: {
        contest: Number(contest.id),
        entry: Number(entry.id),
        voter: user.id,
        score: rawScore,
        reviewText: reviewText || undefined,
      },
      overrideAccess: false,
      user,
    });

    return NextResponse.json(
      {
        vote: {
          id: created.id,
          entryId: entry.id,
          score: rawScore,
          reviewText: reviewText || null,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    const status = getErrorStatus(error);
    return NextResponse.json(
      { error: getErrorMessage(error, "Не удалось сохранить голос.") },
      { status },
    );
  }
}
