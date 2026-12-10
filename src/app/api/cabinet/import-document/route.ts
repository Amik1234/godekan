import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import { canPublishWork, getUserRole } from "@/lib/access/roles";
import {
  deriveTitleFromFilename,
  detectDocumentKind,
  extractDocumentText,
} from "@/lib/documents/extractDocumentText";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export async function POST(request: Request) {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: request.headers });
    if (!user) {
      return NextResponse.json(
        { error: "Войдите в аккаунт, чтобы импортировать документы." },
        { status: 401 },
      );
    }

    const role = getUserRole(user);
    if (!role || !canPublishWork(role)) {
      return NextResponse.json(
        { error: "У вашей роли нет прав на загрузку произведений." },
        { status: 403 },
      );
    }

    const rate = checkRateLimit(
      `cabinet-import-doc:${user.id}:${getClientIp(request)}`,
      10,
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
        { error: "Выберите файл Word (.docx) или PDF." },
        { status: 400 },
      );
    }

    const kind = detectDocumentKind(fileEntry.type || "", fileEntry.name || "");
    if (!kind) {
      return NextResponse.json(
        { error: "Поддерживаются только файлы Word (.docx) и PDF (.pdf)." },
        { status: 400 },
      );
    }

    if (fileEntry.size <= 0 || fileEntry.size > MAX_DOCUMENT_BYTES) {
      return NextResponse.json(
        { error: "Размер файла не должен превышать 25 МБ." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    const mimeType = kind === "docx" ? DOCX_MIME : "application/pdf";
    const safeFilename = fileEntry.name || `book-${Date.now()}.${kind}`;

    const [{ text: extractedText, chapterCount }, created] = await Promise.all([
      extractDocumentText(buffer, kind).catch(() => ({ text: "", chapterCount: 0 })),
      payload.create({
        collection: "media",
        user,
        overrideAccess: false,
        data: {
          alt: deriveTitleFromFilename(safeFilename) || "Файл произведения",
        },
        file: {
          data: buffer,
          mimetype: mimeType,
          name: safeFilename,
          size: fileEntry.size,
        },
      }),
    ]);

    const doc = created as unknown as Record<string, unknown>;
    const id = String(doc.id ?? "");

    return NextResponse.json(
      {
        media: {
          id,
          url: `/api/book-files/${id}`,
          filename: typeof doc.filename === "string" ? doc.filename : safeFilename,
          mimeType,
        },
        extractedText,
        suggestedTitle: deriveTitleFromFilename(safeFilename),
        chapterCount,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Cabinet import document error:", error);
    return NextResponse.json(
      { error: "Не удалось обработать файл. Проверьте формат .docx или .pdf." },
      { status: 500 },
    );
  }
}
