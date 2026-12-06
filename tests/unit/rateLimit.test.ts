import { describe, it, expect } from "vitest";
import { checkRateLimit } from "@/lib/security/rateLimit";

describe("rate limiter", () => {
  it("allows requests up to the limit and blocks excess until window resets", () => {
    const key = `test-key-${Math.random()}`;
    const t0 = 1000000;

    expect(checkRateLimit(key, 2, 10000, t0).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10000, t0 + 100).allowed).toBe(true);

    const blocked = checkRateLimit(key, 2, 10000, t0 + 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const afterWindow = checkRateLimit(key, 2, 10000, t0 + 10001);
    expect(afterWindow.allowed).toBe(true);
  });
});
