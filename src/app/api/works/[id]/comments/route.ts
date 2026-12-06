import { NextResponse } from "next/server";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { canModerateComment, getUserRole } from "@/lib/access/roles";
import { validateCommentDepth } from "@/lib/reactions";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export interface CommentDTO {
  id: string | number;
  body: string;
  parentId: string | number | null;
  isHidden: boolean;
  createdAt: string;
  author: {
    id: string | number | null;
    name: string;
    slug: string | null;
  };
}

function extractId(value: unknown): string | number | null {
  if (typeof value === "string" || typeof value === "number") {
    return value;
  }
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string" || typeof id === "number") {
      return id;
    }
  }
  return null;
}

function toCommentDTO(doc: Record<string, unknown>): CommentDTO {
  const authorValue = doc.author;
  let author: CommentDTO["author"] = {
    id: null,
    name: "Участник годекана",
    slug: null,
  };

  if (authorValue && typeof authorValue === "object") {
    const record = authorValue as Record<string, unknown>;
    author = {
      id: extractId(record),
      name:
        typeof record.name === "string" ? record.name : "Участник годекана",
      slug: typeof record.slug === "string" ? record.slug : null,
    };
  } else if (typeof authorValue === "string" || typeof authorValue === "number") {
    author = {
      id: authorValue,
      name: "Участник годекана",
      slug: null,
    };
  }

  return {
    id: doc.id as string | number,
    body: typeof doc.body === "string" ? doc.body : "",
    parentId: extractId(doc.parent),
    isHidden: Boolean(doc.isHidden),
    createdAt:
      typeof doc.createdAt === "string"
        ? doc.createdAt
        : new Date().toISOString(),
    author,
  };
}

export async function GET(req: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = await getPayload({ config: configPromise });
  const { user } = await payload.auth({ headers: req.headers });

  let workId: string | number;
  try {
    const work = await payload.findByID({
      collection: "works",
      id,
      depth: 0,
      overrideAccess: false,
      user: user ?? undefined,
    });
    workId = work.id;
  } catch {
    return NextResponse.json(
      { error: "Произведение не найдено." },
      { status: 404 },
    );
  }

  const result = await payload.find({
    collection: "comments",
    where: { work: { equals: workId } },
    sort: "createdAt",
    limit: 200,
    depth: 1,
    overrideAccess: false,
    user: user ?? undefined,
  });

  return NextResponse.json(
    {
      comments: result.docs.map((doc) =>
        toCommentDTO(doc as unknown as Record<string, unknown>),
      ),
    },
    { status: 200 },
  );
}

export async function POST(req: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = await getPayload({ config: configPromise });
  const { user } = await payload.auth({ headers: req.headers });

  if (!user) {
    return NextResponse.json(
      { error: "Войдите, чтобы оставить комментарий." },
      { status: 401 },
    );
  }

  const rate = checkRateLimit(
    `comments:${user.id}:${getClientIp(req)}`,
    15,
    60_000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Слишком много комментариев. Повторите через ${rate.retryAfterSeconds} сек.`,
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

  const rawBody =
    payloadBody && typeof payloadBody === "object" && "body" in payloadBody
      ? (payloadBody as { body?: unknown }).body
      : undefined;
  const rawParentId =
    payloadBody && typeof payloadBody === "object" && "parentId" in payloadBody
      ? (payloadBody as { parentId?: unknown }).parentId
      : undefined;

  if (typeof rawBody !== "string" || !rawBody.trim()) {
    return NextResponse.json(
      { error: "Введите текст комментария." },
      { status: 400 },
    );
  }

  const trimmedBody = rawBody.trim();
  if (trimmedBody.length > 2000) {
    return NextResponse.json(
      { error: "Комментарий не должен превышать 2000 символов." },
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

  let validParentId: string | number | undefined;
  if (
    rawParentId !== undefined &&
    rawParentId !== null &&
    rawParentId !== ""
  ) {
    if (typeof rawParentId !== "string" && typeof rawParentId !== "number") {
      return NextResponse.json(
        { error: "Некорректный идентификатор родительского комментария." },
        { status: 400 },
      );
    }

    try {
      const parentDoc = await payload.findByID({
        collection: "comments",
        id: rawParentId,
        depth: 0,
        overrideAccess: false,
        user,
      });

      const parentWorkId = extractId(
        (parentDoc as unknown as { work?: unknown }).work,
      );
      if (parentWorkId === null || String(parentWorkId) !== String(workId)) {
        return NextResponse.json(
          { error: "Родительский комментарий относится к другому произведению." },
          { status: 400 },
        );
      }

      const parentHasParent = Boolean(
        extractId((parentDoc as unknown as { parent?: unknown }).parent),
      );
      if (!validateCommentDepth(parentHasParent)) {
        return NextResponse.json(
          {
            error:
              "Отвечать можно только на комментарии первого уровня (максимум 2 уровня).",
          },
          { status: 400 },
        );
      }

      validParentId = parentDoc.id;
    } catch {
      return NextResponse.json(
        { error: "Родительский комментарий не найден." },
        { status: 404 },
      );
    }
  }

  const created = await payload.create({
    collection: "comments",
    data: {
      work: workId,
      author: user.id,
      parent: validParentId !== undefined ? Number(validParentId) : undefined,
      body: trimmedBody,
      isHidden: false,
    },
    depth: 1,
    overrideAccess: false,
    user,
  });

  return NextResponse.json(
    {
      comment: toCommentDTO(created as unknown as Record<string, unknown>),
    },
    { status: 201 },
  );
}

export async function PATCH(req: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = await getPayload({ config: configPromise });
  const { user } = await payload.auth({ headers: req.headers });

  if (!user) {
    return NextResponse.json(
      { error: "Требуется авторизация." },
      { status: 401 },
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

  const commentId =
    payloadBody && typeof payloadBody === "object" && "commentId" in payloadBody
      ? (payloadBody as { commentId?: unknown }).commentId
      : undefined;
  const isHidden =
    payloadBody && typeof payloadBody === "object" && "isHidden" in payloadBody
      ? (payloadBody as { isHidden?: unknown }).isHidden
      : true;

  if (typeof commentId !== "string" && typeof commentId !== "number") {
    return NextResponse.json(
      { error: "Не указан комментарий." },
      { status: 400 },
    );
  }

  let workId: string | number;
  let workAuthorId: string | number | null = null;
  try {
    const work = await payload.findByID({
      collection: "works",
      id,
      depth: 0,
      overrideAccess: false,
      user,
    });
    workId = work.id;
    workAuthorId = extractId((work as unknown as { author?: unknown }).author);
  } catch {
    return NextResponse.json(
      { error: "Произведение не найдено." },
      { status: 404 },
    );
  }

  const role = getUserRole(user);
  const isWorkAuthor =
    workAuthorId !== null && String(workAuthorId) === String(user.id);
  if (!role || !canModerateComment(role, isWorkAuthor, "hide")) {
    return NextResponse.json(
      { error: "Недостаточно прав для модерации комментария." },
      { status: 403 },
    );
  }

  try {
    const targetComment = await payload.findByID({
      collection: "comments",
      id: commentId,
      depth: 0,
      overrideAccess: false,
      user,
    });
    const commentWorkId = extractId(
      (targetComment as unknown as { work?: unknown }).work,
    );
    if (commentWorkId === null || String(commentWorkId) !== String(workId)) {
      return NextResponse.json(
        { error: "Комментарий не принадлежит этому произведению." },
        { status: 404 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Комментарий не найден." },
      { status: 404 },
    );
  }

  const updated = await payload.update({
    collection: "comments",
    id: commentId,
    data: { isHidden: Boolean(isHidden) },
    depth: 1,
    overrideAccess: false,
    user,
  });

  return NextResponse.json(
    { comment: toCommentDTO(updated as unknown as Record<string, unknown>) },
    { status: 200 },
  );
}

export async function DELETE(req: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = await getPayload({ config: configPromise });
  const { user } = await payload.auth({ headers: req.headers });

  if (!user) {
    return NextResponse.json(
      { error: "Требуется авторизация." },
      { status: 401 },
    );
  }

  const role = getUserRole(user);
  if (!role || !canModerateComment(role, false, "delete")) {
    return NextResponse.json(
      { error: "Удалять комментарии могут только модераторы и администраторы." },
      { status: 403 },
    );
  }

  const url = new URL(req.url);
  let commentId: unknown = url.searchParams.get("commentId");
  if (!commentId) {
    try {
      const body = (await req.json()) as { commentId?: unknown };
      commentId = body?.commentId;
    } catch {
      commentId = null;
    }
  }

  if (typeof commentId !== "string" && typeof commentId !== "number") {
    return NextResponse.json(
      { error: "Не указан комментарий для удаления." },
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

  try {
    const targetComment = await payload.findByID({
      collection: "comments",
      id: commentId,
      depth: 0,
      overrideAccess: false,
      user,
    });
    const commentWorkId = extractId(
      (targetComment as unknown as { work?: unknown }).work,
    );
    if (commentWorkId === null || String(commentWorkId) !== String(workId)) {
      return NextResponse.json(
        { error: "Комментарий не принадлежит этому произведению." },
        { status: 404 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Комментарий не найден." },
      { status: 404 },
    );
  }

  await payload.delete({
    collection: "comments",
    id: commentId,
    overrideAccess: false,
    user,
  });

  return NextResponse.json({ deleted: true, commentId }, { status: 200 });
}
