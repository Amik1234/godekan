import { describe, it, expect } from "vitest";
import { projectContestEntriesForViewer } from "@/lib/contests/queries";

describe("projectContestEntriesForViewer", () => {
  const entries = [
    {
      id: "e1",
      title: "Горная баллада",
      body: "Текст первой работы",
      language: "russian",
      author: { id: "u1", name: "Али", slug: "ali" },
    },
    {
      id: "e2",
      title: "Ветер в ущелье",
      body: "Текст второй работы",
      language: "avar",
      author: { id: "u2", name: "Магомед", slug: "magomed" },
    },
  ];

  const votes = [
    {
      id: "v1",
      entryId: "e1",
      voterId: "u2",
      voterName: "Магомед",
      score: 9,
      reviewText: "Очень сильный финал",
    },
    {
      id: "v2",
      entryId: "e1",
      voterId: "u3",
      voterName: "Патимат",
      score: 8,
      reviewText: "Хороший ритм",
    },
    {
      id: "v3",
      entryId: "e2",
      voterId: "u3",
      voterName: "Патимат",
      score: 10,
      reviewText: "Глубокий образ",
    },
  ];

  it("hides authors and other users' reviews during voting stage for regular viewers", () => {
    const projected = projectContestEntriesForViewer(
      entries,
      votes,
      "voting",
      "u2",
      false,
    );

    expect(projected).toHaveLength(2);

    const first = projected[0];
    expect(first.author).toBeNull();
    expect(first.myVote).toEqual({ score: 9, reviewText: "Очень сильный финал" });
    expect(first.reviews.map((r) => r.reviewText)).toEqual(["Очень сильный финал"]);
    expect(first.reviews.some((r) => r.reviewText === "Хороший ритм")).toBe(false);
    expect(first.avgScore).toBeNull();

    const second = projected[1];
    expect(second.author).toBeNull();
    expect(second.myVote).toBeNull();
    expect(second.reviews).toEqual([]);
  });

  it("reveals authors, all reviews, and scores when stage is finished", () => {
    const projected = projectContestEntriesForViewer(
      entries,
      votes,
      "finished",
      "u2",
      false,
    );

    const first = projected[0];
    expect(first.author).toEqual({ id: "u1", name: "Али", slug: "ali" });
    expect(first.reviews.map((r) => r.reviewText)).toEqual([
      "Очень сильный финал",
      "Хороший ритм",
    ]);
    expect(first.avgScore).toBe(8.5);
    expect(first.voteCount).toBe(2);

    const second = projected[1];
    expect(second.author).toEqual({ id: "u2", name: "Магомед", slug: "magomed" });
    expect(second.reviews.map((r) => r.reviewText)).toEqual(["Глубокий образ"]);
    expect(second.avgScore).toBe(10);
    expect(second.voteCount).toBe(1);
  });

  it("reveals authors and all reviews to moderators even during voting", () => {
    const projected = projectContestEntriesForViewer(
      entries,
      votes,
      "voting",
      "u99",
      true,
    );

    expect(projected[0].author).toEqual({ id: "u1", name: "Али", slug: "ali" });
    expect(projected[0].reviews).toHaveLength(2);
    expect(projected[0].avgScore).toBe(8.5);
  });
});
