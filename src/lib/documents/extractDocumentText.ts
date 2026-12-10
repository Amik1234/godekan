import mammoth from "mammoth";
import { parseWorkChapters } from "@/lib/readerPrefs";

export type SupportedDocumentKind = "docx" | "pdf";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function detectDocumentKind(
  mimeType: string,
  filename: string,
): SupportedDocumentKind | null {
  const lowerMime = mimeType.toLowerCase();
  const lowerName = filename.toLowerCase();
  if (lowerMime === DOCX_MIME || lowerName.endsWith(".docx")) {
    return "docx";
  }
  if (lowerMime === "application/pdf" || lowerName.endsWith(".pdf")) {
    return "pdf";
  }
  return null;
}

export function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function deriveTitleFromFilename(filename: string): string {
  const base = filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return base.slice(0, 140);
}

export async function extractDocumentText(
  buffer: Buffer,
  kind: SupportedDocumentKind,
): Promise<{ text: string; chapterCount: number }> {
  let rawText = "";

  if (kind === "docx") {
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value ?? "";
  } else {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useWorkerFetch: false,
    });
    const pdf = await loadingTask.promise;
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = "";
      let lastY: number | null = null;

      for (const item of content.items) {
        if (!("str" in item)) continue;
        const textItem = item as { str: string; transform?: number[]; hasEOL?: boolean };
        const y = Array.isArray(textItem.transform) ? textItem.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = textItem.str;
        } else {
          currentLine += (currentLine && textItem.str && !currentLine.endsWith(" ") && !textItem.str.startsWith(" ") ? " " : "") + textItem.str;
        }
        if (textItem.hasEOL) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = "";
          lastY = null;
        } else {
          lastY = y;
        }
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      if (lines.length > 0) {
        pages.push(lines.join("\n"));
      }
    }

    rawText = pages.join("\n\n");
  }

  const text = normalizeExtractedText(rawText);
  const chapterCount = text ? parseWorkChapters(text).length : 0;
  return { text, chapterCount };
}
