import { NextResponse } from "next/server";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import {
  MOUNTAIN_REACTIONS,
  isMountainReactionKey,
  toggleReactionState,
  type MountainReactionKey,
} from "@/lib/reactions";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(req: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = await getPayload({ config: configPromise });
  const { user } = await payload.auth({ headers: req.headers });

  if (!user) {
    return NextResponse.json(
      { error: "Войдите, чтобы оставить реакцию." },
      { status: 401 },
    );
  }

  const rate = checkRateLimit(
    `react:${user.id}:${getClientIp(req)}`,
    30,
    60_000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Слишком много запросов. Повторите через ${rate.retryAfterSeconds} сек.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  let payloadBody: unknown;
  try {
    payloadBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Некорректный формат запроса." },
      { status: 400 },
    );
  }

  const reactionKey =
    payloadBody && typeof payloadBody === "object" && "reactionKey" in payloadBody
      ? (payloadBody as { reactionKey?: unknown }).reactionKey
      : undefined;

  if (!isMountainReactionKey(reactionKey)) {
    return NextResponse.json(
      { error: "Неизвестный тип горской реакции." },
      { status: 400 },
    );
  }

  let workId: string | number;
  try {
    const work = await payload.findByID({
      collection: "works",
      id,
      depth: 0,
      overrideAccess: false,
      user,
    });
    workId = work.id;
  } catch {
    return NextResponse.json(
      { error: "Произведение не найдено." },
      { status: 404 },
    );
  }

  const userReactionsResult = await payload.find({
    collection: "reactions",
    where: {
      and: [
        { work: { equals: workId } },
        { user: { equals: user.id } },
      ],
    },
    limit: 20,
    depth: 0,
    overrideAccess: false,
    user,
  });

  const existingKeys = userReactionsResult.docs
    .map((doc) => (doc as unknown as { reactionKey?: unknown }).reactionKey)
    .filter((key): key is MountainReactionKey => isMountainReactionKey(key));

  const { active, next } = toggleReactionState(existingKeys, reactionKey);

  if (active) {
    await payload.create({
      collection: "reactions",
      data: {
        work: workId,
        user: user.id,
        reactionKey,
      },
      overrideAccess: false,
      user,
    });
  } else {
    const toDelete = userReactionsResult.docs.filter(
      (doc) =>
        (doc as unknown as { reactionKey?: unknown }).reactionKey ===
        reactionKey,
    );
    for (const doc of toDelete) {
      await payload.delete({
        collection: "reactions",
        id: doc.id,
        overrideAccess: false,
        user,
      });
    }
  }

  const allReactions = await payload.find({
    collection: "reactions",
    where: { work: { equals: workId } },
    limit: 1000,
    depth: 0,
    overrideAccess: false,
    user,
  });

  const counts = Object.fromEntries(
    MOUNTAIN_REACTIONS.map((reaction) => [reaction.key, 0]),
  ) as Record<MountainReactionKey, number>;

  for (const doc of allReactions.docs) {
    const key = (doc as unknown as { reactionKey?: unknown }).reactionKey;
    if (isMountainReactionKey(key)) {
      counts[key] += 1;
    }
  }

  return NextResponse.json(
    {
      active,
      reactionKey,
      counts,
      userReactions: next,
    },
    { status: 200 },
  );
}
