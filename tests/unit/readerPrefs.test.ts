import { describe, it, expect } from "vitest";
import {
  clampReaderFontSize,
  estimateReadingTimeMinutes,
  parseWorkChapters,
} from "@/lib/readerPrefs";

describe("reader preferences", () => {
  it("clamps reader font size between 16 and 24 px", () => {
    expect(clampReaderFontSize(12)).toBe(16);
    expect(clampReaderFontSize(16)).toBe(16);
    expect(clampReaderFontSize(19)).toBe(19);
    expect(clampReaderFontSize(24)).toBe(24);
    expect(clampReaderFontSize(32)).toBe(24);
  });

  it("handles non-finite values safely by returning default size", () => {
    expect(clampReaderFontSize(Number.NaN)).toBe(18);
    expect(clampReaderFontSize(Number.POSITIVE_INFINITY)).toBe(18);
  });

  it("parses chapters from markdown headings and Russian chapter markers", () => {
    const text = [
      "Вступительный абзац.",
      "",
      "Глава 1. Утро в горах",
      "Солнце встало над аулом.",
      "",
      "## Глава 2. Разговор на годекане",
      "Старейшины собрались у очага.",
    ].join("\n");

    const chapters = parseWorkChapters(text);
    expect(chapters).toHaveLength(3);
    expect(chapters[0]).toMatchObject({ id: "chapter-1", title: "Начало", content: "Вступительный абзац." });
    expect(chapters[1]).toMatchObject({ id: "chapter-2", title: "Глава 1. Утро в горах", content: "Солнце встало над аулом." });
    expect(chapters[2]).toMatchObject({ id: "chapter-3", title: "Глава 2. Разговор на годекане", content: "Старейшины собрались у очага." });
  });

  it("returns single chapter when text has no chapter headings", () => {
    const chapters = parseWorkChapters("Обычный короткий рассказ без глав.");
    expect(chapters).toHaveLength(1);
    expect(chapters[0].content).toBe("Обычный короткий рассказ без глав.");
  });

  it("parses standalone Roman numeral chapter lines without splitting English 'I' sentences", () => {
    const text = [
      "I.",
      "Первый день пути.",
      "",
      "II",
      "Второй день пути.",
      "",
      "I went home and rested.",
    ].join("\n");

    const chapters = parseWorkChapters(text);
    expect(chapters).toHaveLength(2);
    expect(chapters[0]).toMatchObject({ id: "chapter-1", title: "I." });
    expect(chapters[1].content).toContain("I went home and rested.");
  });

  it("estimates reading time with minimum 1 minute", () => {
    expect(estimateReadingTimeMinutes("")).toBe(1);
    expect(estimateReadingTimeMinutes("Короткий стих")).toBe(1);
    const words361 = Array.from({ length: 361 }, () => "слово").join(" ");
    expect(estimateReadingTimeMinutes(words361)).toBe(3);
  });
});
