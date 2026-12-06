import { describe, it, expect } from "vitest";
import { LANGUAGES } from "@/lib/languages";
import { validateShortFormat, slugifyTitle } from "@/lib/validation/workRules";

describe("languages and work rules", () => {
  it("defines exactly 9 required language sections", () => {
    expect(LANGUAGES.map((l) => l.slug)).toEqual([
      "russian",
      "tabasaran",
      "avar",
      "lezgin",
      "dargin",
      "azerbaijani",
      "kumyk",
      "lak",
      "other",
    ]);
  });

  it("handles Dagestani palochka and digraphs in slugify and short format", () => {
    const sample = "Гьажи гъубгъан Ӏуьл. Къуруш аул. Хъахъ!";
    const res = validateShortFormat(sample, 100);
    expect(res.valid).toBe(true);
    expect(res.sentenceCount).toBe(3);
    expect(slugifyTitle("Къибла Ӏали")).toMatch(/^[a-z0-9-]+$/);
    expect(slugifyTitle("Къибла Ӏали")).toBe("qibla-ali");
  });

  it("rejects short format exceeding maxChars", () => {
    const res = validateShortFormat("А".repeat(1201), 1200);
    expect(res.valid).toBe(false);
    expect(res.charCount).toBe(1201);
  });

  it("rejects empty or whitespace-only text in short format", () => {
    const res = validateShortFormat("   \n\t  ");
    expect(res.valid).toBe(false);
    expect(res.charCount).toBe(0);
    expect(res.sentenceCount).toBe(0);
  });
});
