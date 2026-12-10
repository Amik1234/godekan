import config from "@payload-config";
import { headers } from "next/headers";
import { getPayload } from "payload";
import {
  canPublishWork,
  getUserRole,
  isModeratorOrAdmin,
  type UserRole,
} from "@/lib/access/roles";
import type { WorkGenre, WorkStatus } from "@/collections/Works";
import type { LanguageSlug } from "@/lib/languages";
import {
  buildCabinetNotifications,
  type CabinetNotification,
} from "./notifications";

export interface CabinetUser {
  id: string;
  name: string;
  slug: string;
  bio: string;
  aulOrigin: string;
  role: UserRole;
  rankTitle: string;
  canPublish: boolean;
  canModerate: boolean;
}

export interface CabinetWorkItem {
  id: string;
  title: string;
  slug: string;
  body: string;
  genre: WorkGenre;
  language: LanguageSlug;
  status: WorkStatus;
  originalWorkId: string;
  coverImageId: string;
  coverUrl: string | null;
  sourceFileId: string;
  sourceFileUrl: string | null;
  sourceFileName: string | null;
  authorName?: string;
}

export interface OriginalWorkOption {
  id: string;
  title: string;
}

export interface CabinetPostItem {
  id: string;
  title: string;
  slug: string;
  body: string;
  status: "draft" | "published";
}

export interface CabinetDataResult {
  user: CabinetUser | null;
  works: CabinetWorkItem[];
  posts: CabinetPostItem[];
  pendingWorks: CabinetWorkItem[];
  originalOptions: OriginalWorkOption[];
  notifications: CabinetNotification[];
  unavailable: boolean;
}

function mapWorkItem(doc: Record<string, unknown>): CabinetWorkItem {
  const rawOrig = doc.originalWork;
  const originalWorkId =
    rawOrig && typeof rawOrig === "object" && "id" in rawOrig
      ? String((rawOrig as { id: unknown }).id)
      : rawOrig !== undefined && rawOrig !== null
        ? String(rawOrig)
        : "";
  const authorObj =
    doc.author && typeof doc.author === "object"
      ? (doc.author as Record<string, unknown>)
      : null;

  const rawCover = doc.coverImage;
  const coverImageId =
    rawCover && typeof rawCover === "object" && "id" in rawCover
      ? String((rawCover as { id: unknown }).id)
      : rawCover !== undefined && rawCover !== null
        ? String(rawCover)
        : "";
  const coverUrl =
    rawCover && typeof rawCover === "object" && "url" in rawCover && typeof (rawCover as { url?: unknown }).url === "string"
      ? (rawCover as { url: string }).url
      : null;

  const rawSourceFile = doc.sourceFile;
  const sourceFileId =
    rawSourceFile && typeof rawSourceFile === "object" && "id" in rawSourceFile
      ? String((rawSourceFile as { id: unknown }).id)
      : rawSourceFile !== undefined && rawSourceFile !== null
        ? String(rawSourceFile)
        : "";
  const sourceFileUrl = sourceFileId ? `/api/book-files/${sourceFileId}` : null;
  const sourceFileName =
    rawSourceFile &&
    typeof rawSourceFile === "object" &&
    "filename" in rawSourceFile &&
    typeof (rawSourceFile as { filename?: unknown }).filename === "string"
      ? (rawSourceFile as { filename: string }).filename
      : null;

  return {
    id: String(doc.id ?? ""),
    title: typeof doc.title === "string" ? doc.title : "",
    slug: typeof doc.slug === "string" ? doc.slug : "",
    body: typeof doc.body === "string" ? doc.body : "",
    genre: (typeof doc.genre === "string" ? doc.genre : "prose") as WorkGenre,
    language: (typeof doc.language === "string" ? doc.language : "russian") as LanguageSlug,
    status: (typeof doc.status === "string" ? doc.status : "draft") as WorkStatus,
    originalWorkId,
    coverImageId,
    coverUrl,
    sourceFileId,
    sourceFileUrl,
    sourceFileName,
    authorName:
      authorObj && typeof authorObj.name === "string" ? authorObj.name : undefined,
  };
}

export async function getCurrentHeaderUser(): Promise<{
  id: string;
  name: string;
  notificationCount: number;
  canAccessAdmin: boolean;
} | null> {
  try {
    const reqHeaders = await headers();
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: reqHeaders });
    if (!user) return null;
    const rec = user as unknown as Record<string, unknown>;
    const role = getUserRole(user) ?? "reader";
    const canModerate = isModeratorOrAdmin(role);

    const [duelsCountRes, reviewCountRes] = await Promise.all([
      payload
        .count({
          collection: "duels",
          where: {
            and: [
              { status: { in: ["writing", "voting"] } },
              {
                or: [
                  { challenger: { equals: user.id } },
                  { opponent: { equals: user.id } },
                ],
              },
            ],
          },
          user,
          overrideAccess: false,
        })
        .catch(() => ({ totalDocs: 0 })),
      canModerate
        ? payload
            .count({
              collection: "works",
              where: { status: { equals: "review" } },
              user,
              overrideAccess: false,
            })
            .catch(() => ({ totalDocs: 0 }))
        : Promise.resolve({ totalDocs: 0 }),
    ]);

    const notificationCount =
      duelsCountRes.totalDocs + (reviewCountRes.totalDocs > 0 ? 1 : 0);

    return {
      id: String(user.id),
      name: typeof rec.name === "string" && rec.name.trim() ? rec.name : "Участник",
      notificationCount,
      canAccessAdmin: canModerate,
    };
  } catch {
    return null;
  }
}

export async function getCabinetData(): Promise<CabinetDataResult> {
  try {
    const reqHeaders = await headers();
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: reqHeaders });

    if (!user) {
      return {
        user: null,
        works: [],
        posts: [],
        pendingWorks: [],
        originalOptions: [],
        notifications: [],
        unavailable: false,
      };
    }

    const rec = user as unknown as Record<string, unknown>;
    const role = getUserRole(user) ?? "reader";
    const canModerate = isModeratorOrAdmin(role);

    const cabinetUser: CabinetUser = {
      id: String(user.id),
      name: typeof rec.name === "string" ? rec.name : "Участник",
      slug: typeof rec.slug === "string" ? rec.slug : "",
      bio: typeof rec.bio === "string" ? rec.bio : "",
      aulOrigin: typeof rec.aulOrigin === "string" ? rec.aulOrigin : "",
      role,
      rankTitle: typeof rec.rankTitle === "string" ? rec.rankTitle : "Путник",
      canPublish: canPublishWork(role),
      canModerate,
    };

    const [worksRes, postsRes, publishedRes, pendingRes] = await Promise.all([
      payload.find({
        collection: "works",
        where: { author: { equals: user.id } },
        sort: "-updatedAt",
        limit: 100,
        depth: 0,
        user,
        overrideAccess: false,
      }),
      payload.find({
        collection: "posts",
        where: {
          and: [
            { author: { equals: user.id } },
            { type: { equals: "blog" } },
          ],
        },
        sort: "-updatedAt",
        limit: 100,
        depth: 0,
        user,
        overrideAccess: false,
      }),
      payload.find({
        collection: "works",
        where: { status: { equals: "published" } },
        sort: "-createdAt",
        limit: 100,
        depth: 0,
        overrideAccess: false,
      }),
      canModerate
        ? payload.find({
            collection: "works",
            where: { status: { equals: "pending" } },
            sort: "-updatedAt",
            limit: 100,
            depth: 1,
            user,
            overrideAccess: false,
          })
        : Promise.resolve({ docs: [] }),
    ]);

    const userWorks = worksRes.docs.map((doc) =>
      mapWorkItem(doc as unknown as Record<string, unknown>),
    );
    const pendingList = pendingRes.docs.map((doc) =>
      mapWorkItem(doc as unknown as Record<string, unknown>),
    );

    const workIds = userWorks.map((w) => w.id);
    const [commentsRes, duelsRes] = await Promise.all([
      workIds.length > 0
        ? payload.find({
            collection: "comments",
            where: {
              and: [
                { work: { in: workIds } },
                { author: { not_equals: user.id } },
              ],
            },
            sort: "-createdAt",
            limit: 5,
            depth: 1,
            user,
            overrideAccess: false,
          })
        : Promise.resolve({ docs: [] }),
      payload.find({
        collection: "duels",
        where: {
          and: [
            { status: { in: ["writing", "voting"] } },
            {
              or: [
                { challenger: { equals: user.id } },
                { opponent: { equals: user.id } },
              ],
            },
          ],
        },
        limit: 5,
        depth: 0,
        user,
        overrideAccess: false,
      }),
    ]);

    const workById = new Map(userWorks.map((w) => [w.id, w]));
    const recentComments = commentsRes.docs
      .map((c) => {
        const rec = c as unknown as Record<string, unknown>;
        const wid =
          rec.work && typeof rec.work === "object" && "id" in rec.work
            ? String((rec.work as { id: unknown }).id)
            : String(rec.work ?? "");
        const work = workById.get(wid);
        if (!work || !work.slug) return null;
        const authorObj =
          rec.author && typeof rec.author === "object"
            ? (rec.author as Record<string, unknown>)
            : null;
        return {
          id: String(rec.id ?? ""),
          authorName:
            authorObj && typeof authorObj.name === "string"
              ? authorObj.name
              : "Читатель",
          workTitle: work.title,
          workSlug: work.slug,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const activeDuels = duelsRes.docs.map((d) => {
      const rec = d as unknown as Record<string, unknown>;
      return {
        id: String(rec.id ?? ""),
        title: typeof rec.title === "string" ? rec.title : "Дуэль",
        status: typeof rec.status === "string" ? rec.status : "writing",
      };
    });

    const notifications = buildCabinetNotifications({
      pendingModerationCount: canModerate ? pendingList.length : 0,
      recentComments,
      activeDuels,
    });

    const userPosts: CabinetPostItem[] = postsRes.docs.map((doc) => {
      const p = doc as unknown as Record<string, unknown>;
      return {
        id: String(p.id ?? ""),
        title: typeof p.title === "string" ? p.title : "",
        slug: typeof p.slug === "string" ? p.slug : "",
        body: typeof p.body === "string" ? p.body : "",
        status: p.status === "published" ? "published" : "draft",
      };
    });

    return {
      user: cabinetUser,
      works: userWorks,
      posts: userPosts,
      pendingWorks: pendingList,
      originalOptions: publishedRes.docs.map((doc) => {
        const d = doc as unknown as Record<string, unknown>;
        return {
          id: String(d.id ?? ""),
          title: typeof d.title === "string" ? d.title : "Произведение",
        };
      }),
      notifications,
      unavailable: false,
    };
  } catch (error) {
    console.error("Failed to load cabinet data:", error);
    return {
      user: null,
      works: [],
      posts: [],
      pendingWorks: [],
      originalOptions: [],
      notifications: [],
      unavailable: true,
    };
  }
}
