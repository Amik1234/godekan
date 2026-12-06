import { describe, it, expect } from "vitest";
import {
  escapeXml,
  buildIssuePrintableHtml,
  buildIssueEpubBuffer,
  type ExportableIssue,
} from "@/lib/journal/exporter";

const sampleIssue: ExportableIssue = {
  id: "issue-1",
  title: "Бумажный годекан №1",
  slug: "vypusk-1",
  issueNumber: 1,
  publishedAt: "2026-12-06T00:00:00.000Z",
  editorialNote: "Приветственное слово редакции <script>alert(1)</script>.",
  works: [
    {
      id: "w1",
      title: "Къибла Ӏали & друзья",
      authorName: "Расул",
      languageLabel: "Аварский",
      genreLabel: "Проза",
      body: "Первый абзац с палочкой Ӏ.\n\nВторой абзац <b>без тегов</b>.",
    },
  ],
};

describe("journal exporter", () => {
  it("escapes XML/HTML special characters safely", () => {
    expect(escapeXml(`<tag attr="1">&'</tag>`)).toBe(
      "&lt;tag attr=&quot;1&quot;&gt;&amp;&apos;&lt;/tag&gt;",
    );
  });

  it("builds printable HTML with UTF-8, Dagestani characters and escaped XSS", () => {
    const html = buildIssuePrintableHtml(sampleIssue);
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("Къибла Ӏали &amp; друзья");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("\u2014");
  });

  it("handles empty works array cleanly", () => {
    const emptyIssue: ExportableIssue = { ...sampleIssue, works: [] };
    const html = buildIssuePrintableHtml(emptyIssue);
    expect(html).toContain("Бумажный годекан №1");
    const epub = buildIssueEpubBuffer(emptyIssue);
    expect(epub[0]).toBe(0x50); // 'P'
    expect(epub[1]).toBe(0x4b); // 'K'
  });

  it("builds a valid stored-ZIP EPUB buffer containing mimetype and container", () => {
    const epub = buildIssueEpubBuffer(sampleIssue);
    const text = new TextDecoder("utf-8").decode(epub);
    expect(epub[0]).toBe(0x50);
    expect(epub[1]).toBe(0x4b);
    expect(text).toContain("application/epub+zip");
    expect(text).toContain("META-INF/container.xml");
    expect(text).toContain("OEBPS/content.opf");
    expect(text).toContain("OEBPS/chapter-1.xhtml");
  });
});
