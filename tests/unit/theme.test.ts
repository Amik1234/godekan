import { describe, expect, it } from "vitest";
import {
  parseSiteTheme,
  resolveInitialTheme,
  toggleSiteTheme,
} from "@/lib/theme";

describe("site theme helpers", () => {
  it("parses valid theme strings and rejects invalid ones", () => {
    expect(parseSiteTheme("light")).toBe("light");
    expect(parseSiteTheme("dark")).toBe("dark");
    expect(parseSiteTheme("sepia")).toBeNull();
    expect(parseSiteTheme(null)).toBeNull();
  });

  it("resolves stored theme first, otherwise falls back to system preference", () => {
    expect(resolveInitialTheme("dark", false)).toBe("dark");
    expect(resolveInitialTheme("light", true)).toBe("light");
    expect(resolveInitialTheme(null, true)).toBe("dark");
    expect(resolveInitialTheme(null, false)).toBe("light");
  });

  it("toggles between light and dark", () => {
    expect(toggleSiteTheme("light")).toBe("dark");
    expect(toggleSiteTheme("dark")).toBe("light");
  });
});
