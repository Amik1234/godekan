import config from "@payload-config";
import { getPayload } from "payload";

export interface NomineeItem {
  id: string;
  authorName: string;
  authorSlug: string | null;
  workTitle: string | null;
  workSlug: string | null;
  isWinner: boolean;
  citation: string | null;
}

export interface NominationItem {
  id: string;
  year: number;
  title: string;
  slug: string;
  description: string | null;
  status: "open" | "closed";
  nominees: NomineeItem[];
}

export interface YearlyNominations {
  year: number;
  nominations: NominationItem[];
}

export interface NominationListResult {
  years: YearlyNominations[];
  unavailable: boolean;
}

/**
 * Groups nominations by year descending and sorts winners ahead of other nominees.
 */
export function groupNominationsByYear(
  items: NominationItem[],
): YearlyNominations[] {
  const byYear = new Map<number, NominationItem[]>();

  for (const item of items) {
    const sortedNominees = [...item.nominees].sort(
      (a, b) => Number(b.isWinner) - Number(a.isWinner),
    );
    const normalized: NominationItem = {
      ...item,
      nominees: sortedNominees,
    };
    const group = byYear.get(item.year) ?? [];
    group.push(normalized);
    byYear.set(item.year, group);
  }

  return Array.from(byYear.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, nominations]) => ({ year, nominations }));
}

function mapNominee(raw: unknown, idx: number): NomineeItem | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const authorObj =
    rec.author && typeof rec.author === "object"
      ? (rec.author as Record<string, unknown>)
      : null;
  const workObj =
    rec.work && typeof rec.work === "object"
      ? (rec.work as Record<string, unknown>)
      : null;

  return {
    id: rec.id !== undefined ? String(rec.id) : `nominee-${idx}`,
    authorName:
      authorObj && typeof authorObj.name === "string" && authorObj.name.trim()
        ? authorObj.name
        : "Автор годекана",
    authorSlug:
      authorObj && typeof authorObj.slug === "string" ? authorObj.slug : null,
    workTitle:
      workObj && typeof workObj.title === "string" ? workObj.title : null,
    workSlug:
      workObj && typeof workObj.slug === "string" ? workObj.slug : null,
    isWinner: Boolean(rec.isWinner),
    citation: typeof rec.citation === "string" && rec.citation.trim() ? rec.citation : null,
  };
}

export async function listNominations(): Promise<NominationListResult> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: "nominations",
      sort: "-year",
      limit: 100,
      depth: 1,
      overrideAccess: false,
    });

    const items: NominationItem[] = res.docs.map((doc) => {
      const rec = doc as unknown as Record<string, unknown>;
      const rawNominees = Array.isArray(rec.nominees) ? rec.nominees : [];
      return {
        id: String(rec.id ?? ""),
        year: typeof rec.year === "number" ? rec.year : new Date().getFullYear(),
        title: typeof rec.title === "string" ? rec.title : "Номинация",
        slug: typeof rec.slug === "string" ? rec.slug : "",
        description:
          typeof rec.description === "string" && rec.description.trim()
            ? rec.description
            : null,
        status: rec.status === "closed" ? "closed" : "open",
        nominees: rawNominees
          .map((n, idx) => mapNominee(n, idx))
          .filter((n): n is NomineeItem => n !== null),
      };
    });

    return {
      years: groupNominationsByYear(items),
      unavailable: false,
    };
  } catch (err) {
    console.error("Failed to list nominations:", err);
    return { years: [], unavailable: true };
  }
}
