import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import { canPublishWork, getUserRole } from "@/lib/access/roles";
import { validateCabinetWorkInput } from "@/lib/cabinet/validation";
import { slugifyTitle } from "@/lib/validation/workRules";

function getErrorStatus(error: unknown): number {
  if (
    error &&
    typeof error === "object" &&
    "status" in error &&
    typeof (error as { status: unknown }).status === "number"
  ) {
    return (error as { status: number }).status;
  }
  return 500;
}

import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

export async function POST(request: Request) {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: request.headers });
    if (!user) {
      return NextResponse.json(
        { error: "Войдите в аккаунт, чтобы публиковать произведения." },
        { status: 401 },
      );
    }

    const rate = checkRateLimit(
      `cabinet-works:${user.id}:${getClientIp(request)}`,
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
        { error: "У вашей роли нет прав на публикацию произведений." },
        { status: 403 },
      );
    }

    const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") {
      return NextResponse.json({ error: "Некорректный формат запроса." }, { status: 400 });
    }

    const check = validateCabinetWorkInput(raw);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const baseSlug = slugifyTitle(check.data.title) || `work-${Date.now()}`;
    const doc = await payload.create({
      collection: "works",
      user,
      overrideAccess: false,
      data: {
        title: check.data.title,
        body: check.data.body,
        genre: check.data.genre,
        language: check.data.language,
        status: check.data.status,
        ...(check.data.originalWork ? { originalWork: check.data.originalWork } : {}),
        ...(check.data.coverImage ? { coverImage: check.data.coverImage } : {}),
        ...(check.data.sourceFile ? { sourceFile: check.data.sourceFile } : {}),
        slug: `${baseSlug}-${Date.now().toString(36)}`,
        author: Number(user.id),
      },
    });

    return NextResponse.json({ work: doc }, { status: 201 });
  } catch (error) {
    const status = getErrorStatus(error);
    if (status < 500 && error instanceof Error && error.message) {
      return NextResponse.json({ error: error.message }, { status });
    }
    console.error("Cabinet create work error:", error);
    return NextResponse.json(
      { error: "Не удалось сохранить произведение." },
      { status: 500 },
    );
  }
}
