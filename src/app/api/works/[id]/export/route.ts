import { NextResponse } from "next/server";
import { LANGUAGE_LABELS } from "@/lib/languages";
import { findPublishedWorkBySlug } from "@/lib/works";

const GENRE_LABELS: Record<string, string> = {
  poetry: "Поэзия",
  prose: "Проза",
  essay: "Эссе",
  translation: "Перевод",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: slug } = await context.params;
    const url = new URL(request.url);
    const format = (url.searchParams.get("format") ?? "txt").toLowerCase();

    if (format !== "txt" && format !== "html") {
      return NextResponse.json(
        { error: "Неподдерживаемый формат выгрузки. Используйте txt или html." },
        { status: 400 },
      );
    }

    const { work, unavailable } = await findPublishedWorkBySlug(slug);
    if (unavailable) {
      return NextResponse.json(
        { error: "База данных временно недоступна." },
        { status: 503 },
      );
    }
    if (!work) {
      return NextResponse.json(
        { error: "Опубликованное произведение не найдено." },
        { status: 404 },
      );
    }

    const safeFileName = (work.slug || `godekan-work-${work.id}`).replace(
      /[^a-zA-Z0-9_-]/g,
      "-",
    );
    const languageLabel = LANGUAGE_LABELS[work.language] ?? work.language;
    const genreLabel = GENRE_LABELS[work.genre] ?? work.genre;
    const authorLabel = work.author?.name ?? "Автор годекана";

    if (format === "txt") {
      const content = [
        work.title,
        `Автор: ${authorLabel}`,
        `Язык: ${languageLabel} | Жанр: ${genreLabel}`,
        "Источник: Бумажный годекан",
        "",
        "----------------------------------------",
        "",
        work.body,
        "",
      ].join("\n");

      return new NextResponse(content, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeFileName}.txt"`,
        },
      });
    }

    const paragraphs = work.body
      .split(/\n{2,}/)
      .map((p) => `<p>${escapeHtml(p).replaceAll("\n", "<br />")}</p>`)
      .join("\n");

    const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(work.title)} | Бумажный годекан</title>
  <style>
    body {
      font-family: Georgia, "Times New Roman", serif;
      max-width: 720px;
      margin: 2rem auto;
      padding: 0 1.25rem;
      color: #1f1a16;
      line-height: 1.7;
    }
    header {
      border-bottom: 1px solid #d8cfc3;
      padding-bottom: 1rem;
      margin-bottom: 1.5rem;
    }
    h1 { margin: 0 0 0.4rem; font-size: 1.8rem; }
    .meta { color: #5c5146; font-size: 0.95rem; margin: 0; }
    .actions { margin-top: 1rem; }
    .btn {
      display: inline-block;
      padding: 0.45rem 0.9rem;
      border: 1px solid #5c5146;
      border-radius: 6px;
      background: #fffdf9;
      color: #1f1a16;
      cursor: pointer;
      font-size: 0.9rem;
    }
    @media print {
      .actions { display: none; }
      body { margin: 0; }
    }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(work.title)}</h1>
    <p class="meta">${escapeHtml(authorLabel)} · ${escapeHtml(languageLabel)} · ${escapeHtml(genreLabel)}</p>
    <div class="actions">
      <button class="btn" onclick="window.print()">Печать / Сохранить в PDF</button>
    </div>
  </header>
  <main>
    ${paragraphs}
  </main>
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="${safeFileName}.html"`,
      },
    });
  } catch (err) {
    console.error("Work export error:", err);
    return NextResponse.json(
      { error: "Не удалось сформировать файл произведения." },
      { status: 500 },
    );
  }
}
