import { describe, it, expect } from "vitest";
import { clampReaderFontSize } from "@/lib/readerPrefs";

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
});
