import { NextResponse } from "next/server";
import {
  buildIssueEpubBuffer,
  buildIssuePrintableHtml,
  resolveExportFormat,
} from "@/lib/journal/exporter";
import { getPublishedIssueBySlug } from "@/lib/journal/queries";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const url = new URL(request.url);
    const format = resolveExportFormat(url.searchParams.get("format"));

    if (!format) {
      return NextResponse.json(
        { error: "Неподдерживаемый формат выгрузки. Используйте epub или html." },
        { status: 400 },
      );
    }

    const { issue, unavailable } = await getPublishedIssueBySlug(slug);
    if (unavailable) {
      return NextResponse.json(
        { error: "База данных временно недоступна." },
        { status: 503 },
      );
    }
    if (!issue) {
      return NextResponse.json(
        { error: "Опубликованный выпуск не найден." },
        { status: 404 },
      );
    }

    const safeFileName = (issue.slug || `godekan-issue-${issue.issueNumber}`).replace(
      /[^a-zA-Z0-9_-]/g,
      "-",
    );

    if (format === "html") {
      const html = buildIssuePrintableHtml(issue);
      return new NextResponse(html, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": `inline; filename="${safeFileName}.html"`,
        },
      });
    }

    const epubBuffer = buildIssueEpubBuffer(issue);
    return new NextResponse(Buffer.from(epubBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/epub+zip",
        "Content-Disposition": `attachment; filename="${safeFileName}.epub"`,
      },
    });
  } catch (err) {
    console.error("Journal export error:", err);
    return NextResponse.json(
      { error: "Не удалось сформировать электронный сборник." },
      { status: 500 },
    );
  }
}
