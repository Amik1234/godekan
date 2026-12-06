import { NextResponse } from "next/server";
import { escapeXml } from "@/lib/journal/exporter";
import { listPublishedWorks } from "@/lib/works";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  const { works } = await listPublishedWorks();
  const latest = works.slice(0, 30);

  const itemsXml = latest
    .map((w) => {
      const link = `${baseUrl}/works/${encodeURIComponent(w.slug)}`;
      const excerpt = w.body.replace(/\s+/g, " ").trim().slice(0, 280);
      return `    <item>
      <title>${escapeXml(w.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid>${escapeXml(link)}</guid>
      <description>${escapeXml(excerpt)}</description>
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Бумажный годекан</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>Литературный журнал и сообщество авторов на языках Дагестана и русском языке</description>
    <language>ru</language>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
