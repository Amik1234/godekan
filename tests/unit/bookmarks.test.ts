import { describe, expect, it } from "vitest";
import { parseBookmarks, toggleBookmarkInList } from "@/lib/bookmarks";

describe("bookmarks helpers", () => {
  it("parses valid bookmarks and ignores invalid entries", () => {
    expect(parseBookmarks(null)).toEqual([]);
    expect(parseBookmarks("not-json")).toEqual([]);
    const parsed = parseBookmarks(
      JSON.stringify([
        {
          slug: "poem-1",
          title: "Горный ветер",
          authorName: "Расул",
          language: "avar",
          genre: "poetry",
          savedAt: "2026-12-06T00:00:00.000Z",
        },
        { bad: true },
      ]),
    );
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.slug).toBe("poem-1");
  });

  it("toggles bookmark add and remove", () => {
    const added = toggleBookmarkInList(
      [],
      {
        slug: "poem-1",
        title: "Горный ветер",
        authorName: "Расул",
        language: "avar",
        genre: "poetry",
      },
      "2026-12-06T01:00:00.000Z",
    );
    expect(added.saved).toBe(true);
    expect(added.items).toHaveLength(1);

    const removed = toggleBookmarkInList(added.items, {
      slug: "poem-1",
      title: "Горный ветер",
      authorName: "Расул",
      language: "avar",
      genre: "poetry",
    });
    expect(removed.saved).toBe(false);
    expect(removed.items).toEqual([]);
  });
});
