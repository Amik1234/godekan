import { describe, it, expect } from "vitest";
import { GET } from "@/app/api/health/route";

describe("health endpoint", () => {
  it("returns ok status for godekan service", async () => {
    const res = await GET();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data).toEqual({ ok: true, service: "godekan" });
  });
});
