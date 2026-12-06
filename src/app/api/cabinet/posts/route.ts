import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import { canPublishWork, getUserRole } from "@/lib/access/roles";
import { slugifyTitle } from "@/lib/validation/workRules";

import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

export async function POST(request: Request) {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: request.headers });
    if (!user) {
      return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
    }

    const rate = checkRateLimit(
      `cabinet-posts:${user.id}:${getClientIp(request)}`,
      10,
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
    const role = getUserRole(user);
    if (!role || !canPublishWork(role)) {
      return NextResponse.json(
        { error: "Публиковать заметки в блоге могут авторы и редакция." },
        { status: 403 },
      );
    }

    const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const title = typeof raw?.title === "string" ? raw.title.trim() : "";
    const body = typeof raw?.body === "string" ? raw.body.trim() : "";
    const status = raw?.status === "published" ? "published" : "draft";

    if (!title || !body) {
      return NextResponse.json(
        { error: "Укажите заголовок и текст записи." },
        { status: 400 },
      );
    }

    const baseSlug = slugifyTitle(title) || `post-${Date.now()}`;
    const doc = await payload.create({
      collection: "posts",
      user,
      overrideAccess: false,
      data: {
        type: "blog",
        title,
        slug: `${baseSlug}-${Date.now().toString(36)}`,
        body,
        status,
        author: Number(user.id),
        ...(status === "published" ? { publishedAt: new Date().toISOString() } : {}),
      },
    });

    return NextResponse.json({ post: doc }, { status: 201 });
  } catch (error) {
    console.error("Cabinet create blog error:", error);
    return NextResponse.json(
      { error: "Не удалось сохранить запись в блоге." },
      { status: 500 },
    );
  }
}
