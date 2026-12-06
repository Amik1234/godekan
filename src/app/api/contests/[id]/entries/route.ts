import { NextResponse } from "next/server";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { canPublishWork, getUserRole } from "@/lib/access/roles";
import { LANGUAGES, type LanguageSlug } from "@/lib/languages";
import { isContestStage } from "@/lib/contests/rules";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const VALID_LANGUAGES = new Set<string>(LANGUAGES.map((lang) => lang.slug));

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
      { error: "Войдите, чтобы подать работу на конкурс." },
      { status: 401 },
    );
  }

  const role = getUserRole(user);
  if (!role || !canPublishWork(role)) {
    return NextResponse.json(
      { error: "Подавать работы на конкурс могут только авторы." },
      { status: 403 },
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
  const body = typeof record.body === "string" ? record.body.trim() : "";
  const language =
    typeof record.language === "string" ? record.language.trim() : "";

  if (!title) {
    return NextResponse.json(
      { error: "Укажите название конкурсной работы." },
      { status: 400 },
    );
  }
  if (!body) {
    return NextResponse.json(
      { error: "Введите текст конкурсной работы." },
      { status: 400 },
    );
  }
  if (!VALID_LANGUAGES.has(language)) {
    return NextResponse.json(
      { error: "Выберите допустимый язык произведения." },
      { status: 400 },
    );
  }

  let contest: { id: string | number; stage?: unknown; language?: unknown };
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
  if (stage !== "submissions") {
    return NextResponse.json(
      { error: "Приём работ на этот конкурс закрыт." },
      { status: 403 },
    );
  }

  if (
    typeof contest.language === "string" &&
    contest.language !== "all" &&
    contest.language !== language
  ) {
    return NextResponse.json(
      { error: "Язык работы не соответствует условиям конкурса." },
      { status: 400 },
    );
  }

  try {
    const created = await payload.create({
      collection: "contest-entries",
      data: {
        contest: Number(contest.id),
        title,
        body,
        language: language as LanguageSlug,
        author: user.id,
      },
      overrideAccess: false,
      user,
    });

    return NextResponse.json(
      {
        entry: {
          id: created.id,
          title: created.title,
          body: created.body,
          language: created.language,
          author: null,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    const status = getErrorStatus(error);
    return NextResponse.json(
      { error: getErrorMessage(error, "Не удалось подать работу на конкурс.") },
      { status },
    );
  }
}
