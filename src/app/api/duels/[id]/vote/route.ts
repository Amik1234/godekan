import { NextResponse } from "next/server";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { extractRelationId } from "@/lib/contests/rules";
import { canVoteInDuel, isDuelStatus } from "@/lib/duels/rules";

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
      { error: "Войдите, чтобы проголосовать в дуэли." },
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
  const side = record.side;

  if (side !== "challenger" && side !== "opponent") {
    return NextResponse.json(
      { error: "Выберите сторону голосования: инициатор или соперник." },
      { status: 400 },
    );
  }

  let duel: {
    id: string | number;
    status?: unknown;
    challenger?: unknown;
    opponent?: unknown;
  };
  try {
    duel = await payload.findByID({
      collection: "duels",
      id,
      depth: 0,
      overrideAccess: false,
      user,
    });
  } catch {
    return NextResponse.json({ error: "Дуэль не найдена." }, { status: 404 });
  }

  const status = isDuelStatus(duel.status) ? duel.status : "open";
  const challengerId = String(extractRelationId(duel.challenger) ?? "");
  const opponentId = String(extractRelationId(duel.opponent) ?? "");

  if (
    !canVoteInDuel({
      userId: String(user.id),
      challengerId,
      opponentId,
      status,
    })
  ) {
    return NextResponse.json(
      {
        error:
          "Голосование недоступно или вы являетесь участником этой дуэли.",
      },
      { status: 403 },
    );
  }

  try {
    const existing = await payload.find({
      collection: "duel-votes",
      where: {
        and: [
          { duel: { equals: duel.id } },
          { voter: { equals: user.id } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: false,
      user,
    });

    if (existing.totalDocs > 0) {
      return NextResponse.json(
        { error: "Вы уже проголосовали в этой дуэли." },
        { status: 409 },
      );
    }

    const vote = await payload.create({
      collection: "duel-votes",
      data: {
        duel: Number(duel.id),
        voter: user.id,
        side,
      },
      overrideAccess: false,
      user,
    });

    return NextResponse.json({ vote }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Не удалось сохранить голос.") },
      { status: getErrorStatus(error) },
    );
  }
}
