import { describe, expect, it } from "vitest";
import {
  deriveTitleFromFilename,
  detectDocumentKind,
  normalizeExtractedText,
} from "@/lib/documents/extractDocumentText";

describe("extractDocumentText helpers", () => {
  it("detects docx and pdf by mime type or extension", () => {
    expect(detectDocumentKind("application/pdf", "book.bin")).toBe("pdf");
    expect(detectDocumentKind("application/octet-stream", "novel.PDF")).toBe("pdf");
    expect(
      detectDocumentKind(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "story.bin",
      ),
    ).toBe("docx");
    expect(detectDocumentKind("", "story.docx")).toBe("docx");
    expect(detectDocumentKind("image/jpeg", "cover.jpg")).toBeNull();
  });

  it("normalizes line breaks and excess blank lines", () => {
    const raw = "Глава 1\r\n\r\n\r\n  Первый абзац.   \r\n\n\n\nВторой абзац.\t \n";
    expect(normalizeExtractedText(raw)).toBe(
      "Глава 1\n\n  Первый абзац.\n\nВторой абзац.",
    );
  });

  it("derives readable title from filename", () => {
    expect(deriveTitleFromFilename("ТА_ЧТО_НАДЕЛА_ДОСПЕХИ_БРАТА.docx")).toBe(
      "ТА ЧТО НАДЕЛА ДОСПЕХИ БРАТА",
    );
    expect(deriveTitleFromFilename("Узор_который_нельзя_доткать.pdf")).toBe(
      "Узор который нельзя доткать",
    );
  });
});
