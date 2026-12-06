import { describe, it, expect } from "vitest";
import { groupNominationsByYear, type NominationItem } from "@/lib/nominations/queries";

describe("nomination queries", () => {
  it("groups nominations by year descending and puts winners first", () => {
    const items: NominationItem[] = [
      {
        id: "n1",
        year: 2025,
        title: "Поэзия года",
        slug: "poeziya-2025",
        description: null,
        status: "closed",
        nominees: [
          { id: "m1", authorName: "Али", authorSlug: "ali", workTitle: "Стих 1", workSlug: "s1", isWinner: false, citation: null },
          { id: "m2", authorName: "Фатима", authorSlug: "fatima", workTitle: "Стих 2", workSlug: "s2", isWinner: true, citation: "За глубину" },
        ],
      },
      {
        id: "n2",
        year: 2026,
        title: "Проза года",
        slug: "proza-2026",
        description: null,
        status: "open",
        nominees: [],
      },
    ];

    const grouped = groupNominationsByYear(items);
    expect(grouped.map((g) => g.year)).toEqual([2026, 2025]);
    expect(grouped[1].nominations[0].nominees[0].authorName).toBe("Фатима");
    expect(grouped[0].nominations[0].nominees).toEqual([]);
  });
});
