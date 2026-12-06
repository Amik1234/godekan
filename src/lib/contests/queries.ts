import { getPayload } from "payload";
import configPromise from "@payload-config";
import { getUserRole, isModeratorOrAdmin } from "@/lib/access/roles";
import {
  computeContestStandings,
  extractRelationId,
  isContestStage,
  maskBlindEntry,
  type ContestGenre,
  type ContestStage,
} from "@/lib/contests/rules";

export interface ContestItem {
  id: string | number;
  title: string;
  slug: string;
  description: string;
  genre: ContestGenre;
  language: string;
  stage: ContestStage;
  submissionsDeadline: string | null;
  votingDeadline: string | null;
}

export interface ContestEntryAuthorRef {
  id: string | number;
  name: string;
  slug: string | null;
}

export interface ContestEntryInput {
  id: string | number;
  title: string;
  body: string;
  language: string;
  author?: ContestEntryAuthorRef | string | number | null;
  createdAt?: string;
}

export interface ContestVoteInput {
  id?: string | number;
  entryId: string | number;
  voterId: string | number;
  voterName?: string;
  score: number;
  reviewText?: string | null;
  createdAt?: string;
}

export interface ProjectedContestReview {
  id?: string | number;
  voterId: string | number;
  voterName: string;
  score: number;
  reviewText: string;
  createdAt?: string;
}

export interface ProjectedContestEntry {
  id: string | number;
  title: string;
  body: string;
  language: string;
  createdAt?: string;
  author: ContestEntryAuthorRef | string | number | null;
  isOwnEntry: boolean;
  myVote: { score: number; reviewText: string | null } | null;
  reviews: ProjectedContestReview[];
  avgScore: number | null;
  voteCount: number | null;
}

export interface ContestStandingItem {
  entryId: string;
  title: string;
  avgScore: number;
  voteCount: number;
}

/**
 * Projects contest entries and votes for a specific viewer.
 * Hides authors, aggregate scores, and other users' reviews until stage === "finished"
 * (unless the viewer is a moderator/admin).
 */
export function projectContestEntriesForViewer(
  entries: ContestEntryInput[],
  votes: ContestVoteInput[],
  stage: ContestStage,
  viewerId: string | number | null,
  isModerator = false,
): ProjectedContestEntry[] {
  const canRevealAll = stage === "finished" || isModerator;
  const viewerKey = viewerId !== null && viewerId !== undefined ? String(viewerId) : null;

  const votesByEntry = new Map<string, ContestVoteInput[]>();
  for (const vote of votes) {
    const key = String(vote.entryId);
    const list = votesByEntry.get(key) ?? [];
    list.push(vote);
    votesByEntry.set(key, list);
  }

  return entries.map((entry) => {
    const masked = maskBlindEntry(entry, stage, isModerator);
    const authorId = extractRelationId(entry.author);
    const isOwnEntry =
      viewerKey !== null && authorId !== null && String(authorId) === viewerKey;

    const entryVotes = votesByEntry.get(String(entry.id)) ?? [];
    const viewerVote =
      viewerKey !== null
        ? entryVotes.find((vote) => String(vote.voterId) === viewerKey) ?? null
        : null;

    const visibleVotes = canRevealAll
      ? entryVotes
      : viewerVote
        ? [viewerVote]
        : [];

    const reviews: ProjectedContestReview[] = visibleVotes
      .filter((vote) => typeof vote.reviewText === "string" && vote.reviewText.trim().length > 0)
      .map((vote) => ({
        id: vote.id,
        voterId: vote.voterId,
        voterName: vote.voterName?.trim() || "Участник годекана",
        score: vote.score,
        reviewText: (vote.reviewText ?? "").trim(),
        createdAt: vote.createdAt,
      }));

    let avgScore: number | null = null;
    let voteCount: number | null = null;
    if (canRevealAll) {
      voteCount = entryVotes.length;
      if (entryVotes.length > 0) {
        const sum = entryVotes.reduce((acc, vote) => acc + vote.score, 0);
        avgScore = Math.round((sum / entryVotes.length) * 100) / 100;
      } else {
        avgScore = 0;
      }
    }

    return {
      id: entry.id,
      title: entry.title,
      body: entry.body,
      language: entry.language,
      createdAt: entry.createdAt,
      author: masked.author ?? null,
      isOwnEntry,
      myVote: viewerVote
        ? {
            score: viewerVote.score,
            reviewText:
              typeof viewerVote.reviewText === "string" && viewerVote.reviewText.trim()
                ? viewerVote.reviewText.trim()
                : null,
          }
        : null,
      reviews,
      avgScore,
      voteCount,
    };
  });
}

function toContestItem(doc: Record<string, unknown>): ContestItem {
  const stage = isContestStage(doc.stage) ? doc.stage : "submissions";
  const genre: ContestGenre = doc.genre === "poetry" ? "poetry" : "prose";

  return {
    id: doc.id as string | number,
    title: typeof doc.title === "string" ? doc.title : "Конкурс",
    slug: typeof doc.slug === "string" ? doc.slug : String(doc.id ?? ""),
    description: typeof doc.description === "string" ? doc.description : "",
    genre,
    language: typeof doc.language === "string" ? doc.language : "all",
    stage,
    submissionsDeadline:
      typeof doc.submissionsDeadline === "string" ? doc.submissionsDeadline : null,
    votingDeadline:
      typeof doc.votingDeadline === "string" ? doc.votingDeadline : null,
  };
}

function toAuthorRef(value: unknown): ContestEntryAuthorRef | null {
  if (!value) return null;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const id = extractRelationId(record);
    if (id === null) return null;
    return {
      id,
      name: typeof record.name === "string" ? record.name : "Участник годекана",
      slug: typeof record.slug === "string" ? record.slug : null,
    };
  }
  if (typeof value === "string" || typeof value === "number") {
    return {
      id: value,
      name: "Участник годекана",
      slug: null,
    };
  }
  return null;
}

function toEntryInput(doc: Record<string, unknown>): ContestEntryInput {
  return {
    id: doc.id as string | number,
    title: typeof doc.title === "string" ? doc.title : "Без названия",
    body: typeof doc.body === "string" ? doc.body : "",
    language: typeof doc.language === "string" ? doc.language : "russian",
    author: toAuthorRef(doc.author),
    createdAt: typeof doc.createdAt === "string" ? doc.createdAt : undefined,
  };
}

function toVoteInput(doc: Record<string, unknown>): ContestVoteInput | null {
  const entryId = extractRelationId(doc.entry);
  const voterId = extractRelationId(doc.voter);
  if (entryId === null || voterId === null) {
    return null;
  }

  let voterName = "Участник годекана";
  if (doc.voter && typeof doc.voter === "object" && "name" in doc.voter) {
    const rawName = (doc.voter as { name?: unknown }).name;
    if (typeof rawName === "string" && rawName.trim()) {
      voterName = rawName.trim();
    }
  }

  return {
    id: doc.id as string | number,
    entryId,
    voterId,
    voterName,
    score: typeof doc.score === "number" ? doc.score : 0,
    reviewText: typeof doc.reviewText === "string" ? doc.reviewText : null,
    createdAt: typeof doc.createdAt === "string" ? doc.createdAt : undefined,
  };
}

/**
 * Lists all literary contests ordered by creation date descending.
 */
export async function listContests(): Promise<{
  contests: ContestItem[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const result = await payload.find({
      collection: "contests",
      limit: 50,
      sort: "-createdAt",
      depth: 0,
      overrideAccess: false,
    });

    return {
      contests: result.docs.map((doc) =>
        toContestItem(doc as unknown as Record<string, unknown>),
      ),
      unavailable: false,
    };
  } catch (error) {
    console.error("[contests] Failed to list contests from Payload:", error);
    return { contests: [], unavailable: true };
  }
}

/**
 * Fetches a single contest by slug along with viewer-projected entries and standings.
 */
export async function getContestDetailBySlug(
  slug: string,
  user?: Record<string, unknown> | null,
): Promise<{
  contest: ContestItem | null;
  entries: ProjectedContestEntry[];
  standings: ContestStandingItem[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const typedUser = (user ?? undefined) as Parameters<typeof payload.find>[0]["user"];
    const contestResult = await payload.find({
      collection: "contests",
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      overrideAccess: false,
      user: typedUser,
    });

    const contestDoc = contestResult.docs[0];
    if (!contestDoc) {
      return { contest: null, entries: [], standings: [], unavailable: false };
    }

    const contest = toContestItem(contestDoc as unknown as Record<string, unknown>);
    const isModerator = isModeratorOrAdmin(getUserRole(user));
    const viewerId = extractRelationId(user);

    const [entriesResult, votesResult] = await Promise.all([
      payload.find({
        collection: "contest-entries",
        where: { contest: { equals: contest.id } },
        limit: 200,
        sort: "createdAt",
        depth: 1,
        overrideAccess: false,
        user: typedUser,
      }),
      payload.find({
        collection: "contest-votes",
        where: { contest: { equals: contest.id } },
        limit: 1000,
        sort: "createdAt",
        depth: 1,
        overrideAccess: false,
        user: typedUser,
      }),
    ]);

    const rawEntries = entriesResult.docs.map((doc) =>
      toEntryInput(doc as unknown as Record<string, unknown>),
    );
    const rawVotes = votesResult.docs
      .map((doc) => toVoteInput(doc as unknown as Record<string, unknown>))
      .filter((vote): vote is ContestVoteInput => vote !== null);

    const entries = projectContestEntriesForViewer(
      rawEntries,
      rawVotes,
      contest.stage,
      viewerId,
      isModerator,
    );

    const standings =
      contest.stage === "finished" || isModerator
        ? computeContestStandings(
            rawEntries.map((entry) => ({
              id: String(entry.id),
              title: entry.title,
            })),
            rawVotes.map((vote) => ({
              entryId: String(vote.entryId),
              score: vote.score,
            })),
          )
        : [];

    return {
      contest,
      entries,
      standings,
      unavailable: false,
    };
  } catch (error) {
    console.error(`[contests] Failed to load contest "${slug}" from Payload:`, error);
    return { contest: null, entries: [], standings: [], unavailable: true };
  }
}

export { formatContestDate } from "@/lib/contests/rules";
