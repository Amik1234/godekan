import config from "@payload-config";
import { getPayload } from "payload";
import { WORK_GENRES } from "@/collections/Works";
import { LANGUAGE_LABELS, type LanguageSlug } from "@/lib/languages";
import type { ExportableIssue, ExportableWork } from "./exporter";

export interface JournalIssueSummary {
  id: string;
  title: string;
  slug: string;
  issueNumber: number;
  publishedAt: string | null;
  editorialNote: string | null;
  workCount: number;
}

export interface JournalIssueListResult {
  issues: JournalIssueSummary[];
  unavailable: boolean;
}

export interface JournalIssueDetailResult {
  issue: ExportableIssue | null;
  unavailable: boolean;
}

function mapWorkDoc(doc: unknown): ExportableWork | null {
  if (!doc || typeof doc !== "object") return null;
  const record = doc as Record<string, unknown>;
  const id = record.id !== undefined ? String(record.id) : "";
  const title = typeof record.title === "string" ? record.title : "";
  if (!id || !title) return null;

  const authorObj =
    record.author && typeof record.author === "object"
      ? (record.author as Record<string, unknown>)
      : null;
  const authorName =
    authorObj && typeof authorObj.name === "string" && authorObj.name.trim()
      ? authorObj.name
      : "Автор годекана";

  const langSlug = (typeof record.language === "string" && record.language in LANGUAGE_LABELS
    ? record.language
    : "russian") as LanguageSlug;
  const genreSlug = typeof record.genre === "string" ? record.genre : "prose";
  const genreLabel =
    WORK_GENRES.find((g) => g.slug === genreSlug)?.label ?? "Проза";

  return {
    id,
    title,
    authorName,
    languageLabel: LANGUAGE_LABELS[langSlug],
    genreLabel,
    body: typeof record.body === "string" ? record.body : "",
  };
}

/**
 * Maps a Payload journal-issues document into an ExportableIssue DTO.
 */
export function mapIssueDocToExportable(doc: Record<string, unknown>): ExportableIssue {
  const rawWorks = Array.isArray(doc.works) ? doc.works : [];
  const works = rawWorks
    .map((w) => mapWorkDoc(w))
    .filter((w): w is ExportableWork => w !== null);

  return {
    id: String(doc.id ?? ""),
    title: typeof doc.title === "string" ? doc.title : "Выпуск журнала",
    slug: typeof doc.slug === "string" ? doc.slug : "",
    issueNumber: typeof doc.issueNumber === "number" ? doc.issueNumber : 1,
    publishedAt: typeof doc.publishedAt === "string" ? doc.publishedAt : null,
    editorialNote: typeof doc.editorialNote === "string" ? doc.editorialNote : null,
    works,
  };
}

export async function listPublishedIssues(limit = 50): Promise<JournalIssueListResult> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: "journal-issues",
      where: { status: { equals: "published" } },
      sort: "-issueNumber",
      limit,
      depth: 0,
      overrideAccess: false,
    });

    const issues: JournalIssueSummary[] = res.docs.map((doc) => {
      const record = doc as unknown as Record<string, unknown>;
      const worksArr = Array.isArray(record.works) ? record.works : [];
      return {
        id: String(record.id ?? ""),
        title: typeof record.title === "string" ? record.title : "Выпуск журнала",
        slug: typeof record.slug === "string" ? record.slug : "",
        issueNumber: typeof record.issueNumber === "number" ? record.issueNumber : 1,
        publishedAt: typeof record.publishedAt === "string" ? record.publishedAt : null,
        editorialNote: typeof record.editorialNote === "string" ? record.editorialNote : null,
        workCount: worksArr.length,
      };
    });

    return { issues, unavailable: false };
  } catch (err) {
    console.error("Failed to list published journal issues:", err);
    return { issues: [], unavailable: true };
  }
}

export async function getPublishedIssueBySlug(
  slug: string,
): Promise<JournalIssueDetailResult> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: "journal-issues",
      where: {
        and: [{ slug: { equals: slug } }, { status: { equals: "published" } }],
      },
      limit: 1,
      depth: 2,
      overrideAccess: false,
    });

    const doc = res.docs[0];
    if (!doc) {
      return { issue: null, unavailable: false };
    }

    return {
      issue: mapIssueDocToExportable(doc as unknown as Record<string, unknown>),
      unavailable: false,
    };
  } catch (err) {
    console.error("Failed to fetch journal issue by slug:", err);
    return { issue: null, unavailable: true };
  }
}
