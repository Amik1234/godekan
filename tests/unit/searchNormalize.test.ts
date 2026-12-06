import { describe, it, expect } from "vitest";
import {
  normalizeDagestaniQuery,
  expandDagestaniVariants,
} from "@/lib/search/normalize";

describe("dagestani search normalization", () => {
  it("normalizes whitespace and lowercase palochka to uppercase palochka", () => {
    expect(normalizeDagestaniQuery("   Къибла   ӏали  ")).toBe("Къибла Ӏали");
  });

  it("expands palochka variants so both U+04C0 and U+04CF match", () => {
    const variants = expandDagestaniVariants("Ӏали");
    expect(variants).toContain("Ӏали");
    expect(variants).toContain("ӏали");
  });

  it("returns empty array for blank query", () => {
    expect(expandDagestaniVariants("   ")).toEqual([]);
  });
});
