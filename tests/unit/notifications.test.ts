import { describe, it, expect } from "vitest";
import { buildCabinetNotifications } from "@/lib/cabinet/notifications";

describe("cabinet notifications", () => {
  it("builds moderation, duel, and comment notifications in order", () => {
    const items = buildCabinetNotifications({
      pendingModerationCount: 2,
      activeDuels: [{ id: "d1", title: "Поединок", status: "writing" }],
      recentComments: [
        { id: "c1", authorName: "Расул", workTitle: "Стих", workSlug: "stih" },
      ],
    });
    expect(items).toHaveLength(3);
    expect(items[0].kind).toBe("moderation");
    expect(items[1].href).toBe("/duels/d1");
    expect(items[2].href).toBe("/works/stih");
  });

  it("returns empty list when there are no events", () => {
    expect(
      buildCabinetNotifications({
        pendingModerationCount: 0,
        activeDuels: [],
        recentComments: [],
      }),
    ).toEqual([]);
  });
});
