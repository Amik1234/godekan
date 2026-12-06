import { describe, it, expect } from "vitest";
import { mapIssueDocToExportable } from "@/lib/journal/queries";
import { resolveExportFormat } from "@/lib/journal/exporter";

describe("journal queries mapping", () => {
  it("maps issue document with works and author fallback cleanly", () => {
    const mapped = mapIssueDocToExportable({
      id: 42,
      title: "Выпуск №2",
      slug: "vypusk-2",
      issueNumber: 2,
      publishedAt: "2026-12-06T00:00:00.000Z",
      editorialNote: "Слово редакции",
      works: [
        {
          id: "w1",
          title: "Горный ветер",
          language: "avar",
          genre: "prose",
          body: "Текст произведения",
          author: { id: "u1", name: "Ахмед" },
        },
        {
          id: "w2",
          title: "Без автора",
          language: "unknown-lang",
          genre: "poetry",
          body: "Стихи",
        },
      ],
    });

    expect(mapped.id).toBe("42");
    expect(mapped.works).toHaveLength(2);
    expect(mapped.works[0]).toMatchObject({
      title: "Горный ветер",
      authorName: "Ахмед",
      languageLabel: "Аварский",
      genreLabel: "Проза",
    });
    expect(mapped.works[1]).toMatchObject({
      authorName: "Автор годекана",
      languageLabel: "Русский",
      genreLabel: "Поэзия",
    });
  });

  it("validates export format parameter", () => {
    expect(resolveExportFormat("epub")).toBe("epub");
    expect(resolveExportFormat("html")).toBe("html");
    expect(resolveExportFormat("exe")).toBeNull();
    expect(resolveExportFormat(null)).toBe("epub");
  });
});
