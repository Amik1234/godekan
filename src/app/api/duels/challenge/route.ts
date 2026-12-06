import { NextResponse } from "next/server";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { DUEL_GENRES, type DuelGenre } from "@/lib/duels/rules";
import { LANGUAGES, type LanguageSlug } from "@/lib/languages";

const VALID_LANGUAGES = new Set<string>(LANGUAGES.map((lang) => lang.slug));
const VALID_GENRES = new Set<string>(DUEL_GENRES.map((genre) => genre.slug));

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

export async function POST(req: Request) {
  const payload = await getPayload({ config: configPromise });
  const { user } = await payload.auth({ headers: req.headers });

  if (!user) {
    return NextResponse.json(
      { error: "Войдите, чтобы бросить вызов на дуэль." },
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

  const title = typeof record.title === "string" ? record.title.trim() : "";
  const topic = typeof record.topic === "string" ? record.topic.trim() : "";
  const genre = typeof record.genre === "string" ? record.genre.trim() : "";
  const language =
    typeof record.language === "string" ? record.language.trim() : "";
  const submissionDeadlineRaw =
    typeof record.submissionDeadline === "string"
      ? record.submissionDeadline.trim()
      : "";

  if (!title) {
    return NextResponse.json(
      { error: "Укажите название дуэли." },
      { status: 400 },
    );
  }

  if (!VALID_GENRES.has(genre)) {
    return NextResponse.json(
      { error: "Выберите допустимый жанр дуэли." },
      { status: 400 },
    );
  }

  if (!VALID_LANGUAGES.has(language)) {
    return NextResponse.json(
      { error: "Выберите допустимый язык дуэли." },
      { status: 400 },
    );
  }

  let submissionDeadline: string | undefined;
  if (submissionDeadlineRaw) {
    const parsedMs = Date.parse(submissionDeadlineRaw);
    if (Number.isNaN(parsedMs)) {
      return NextResponse.json(
        { error: "Указан некорректный срок подачи текстов." },
        { status: 400 },
      );
    }
    submissionDeadline = new Date(parsedMs).toISOString();
  }

  try {
    const duel = await payload.create({
      collection: "duels",
      data: {
        title,
        topic: topic || undefined,
        topicAgreedByChallenger: Boolean(topic),
        topicAgreedByOpponent: false,
        genre: genre as DuelGenre,
        language: language as LanguageSlug,
        status: "open",
        challenger: user.id,
        submissionDeadline,
      },
      overrideAccess: false,
      user,
    });

    return NextResponse.json({ duel }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Не удалось создать дуэль.") },
      { status: getErrorStatus(error) },
    );
  }
}
