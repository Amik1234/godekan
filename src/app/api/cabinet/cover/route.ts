import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import { canPublishWork, getUserRole } from "@/lib/access/roles";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

const MAX_COVER_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

export async function POST(request: Request) {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: request.headers });
    if (!user) {
      return NextResponse.json(
        { error: "Войдите в аккаунт, чтобы загружать обложки." },
        { status: 401 },
      );
    }

    const role = getUserRole(user);
    if (!role || !canPublishWork(role)) {
      return NextResponse.json(
        { error: "У вашей роли нет прав на загрузку обложек." },
        { status: 403 },
      );
    }

    const rate = checkRateLimit(
      `cabinet-cover:${user.id}:${getClientIp(request)}`,
      15,
      60_000,
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Слишком много загрузок. Повторите через ${rate.retryAfterSeconds} сек.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json(
        { error: "Ожидались данные формы (multipart/form-data)." },
        { status: 400 },
      );
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Выберите файл изображения для обложки." },
        { status: 400 },
      );
    }

    if (!ALLOWED_MIME_TYPES.has(fileEntry.type)) {
      return NextResponse.json(
        { error: "Поддерживаются только изображения JPG, PNG, WebP, AVIF или GIF." },
        { status: 400 },
      );
    }

    if (fileEntry.size <= 0 || fileEntry.size > MAX_COVER_BYTES) {
      return NextResponse.json(
        { error: "Размер обложки не должен превышать 5 МБ." },
        { status: 400 },
      );
    }

    const altRaw = formData.get("alt");
    const alt =
      typeof altRaw === "string" && altRaw.trim()
        ? altRaw.trim().slice(0, 140)
        : "Обложка произведения";

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    const created = await payload.create({
      collection: "media",
      user,
      overrideAccess: false,
      data: { alt },
      file: {
        data: buffer,
        mimetype: fileEntry.type,
        name: fileEntry.name || `cover-${Date.now()}.jpg`,
        size: fileEntry.size,
      },
    });

    const doc = created as unknown as Record<string, unknown>;
    return NextResponse.json(
      {
        media: {
          id: String(doc.id ?? ""),
          url: typeof doc.url === "string" ? doc.url : "",
          filename: typeof doc.filename === "string" ? doc.filename : "",
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Cabinet upload cover error:", error);
    return NextResponse.json(
      { error: "Не удалось загрузить обложку." },
      { status: 500 },
    );
  }
}
