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
  authorName?: string;
}

export interface OriginalWorkOption {
  id: string;
  title: string;
}

export interface CabinetDataResult {
  user: CabinetUser | null;
  works: CabinetWorkItem[];
  pendingWorks: CabinetWorkItem[];
  originalOptions: OriginalWorkOption[];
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

  return {
    id: String(doc.id ?? ""),
    title: typeof doc.title === "string" ? doc.title : "",
    slug: typeof doc.slug === "string" ? doc.slug : "",
    body: typeof doc.body === "string" ? doc.body : "",
    genre: (typeof doc.genre === "string" ? doc.genre : "prose") as WorkGenre,
    language: (typeof doc.language === "string" ? doc.language : "russian") as LanguageSlug,
    status: (typeof doc.status === "string" ? doc.status : "draft") as WorkStatus,
    originalWorkId,
    authorName:
      authorObj && typeof authorObj.name === "string" ? authorObj.name : undefined,
  };
}

export async function getCurrentHeaderUser(): Promise<{
  id: string;
  name: string;
} | null> {
  try {
    const reqHeaders = await headers();
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: reqHeaders });
    if (!user) return null;
    const rec = user as unknown as Record<string, unknown>;
    return {
      id: String(user.id),
      name: typeof rec.name === "string" && rec.name.trim() ? rec.name : "Участник",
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
        pendingWorks: [],
        originalOptions: [],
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

    const [worksRes, publishedRes, pendingRes] = await Promise.all([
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

    return {
      user: cabinetUser,
      works: worksRes.docs.map((doc) =>
        mapWorkItem(doc as unknown as Record<string, unknown>),
      ),
      pendingWorks: pendingRes.docs.map((doc) =>
        mapWorkItem(doc as unknown as Record<string, unknown>),
      ),
      originalOptions: publishedRes.docs.map((doc) => {
        const d = doc as unknown as Record<string, unknown>;
        return {
          id: String(d.id ?? ""),
          title: typeof d.title === "string" ? d.title : "Произведение",
        };
      }),
      unavailable: false,
    };
  } catch (error) {
    console.error("Failed to load cabinet data:", error);
    return {
      user: null,
      works: [],
      pendingWorks: [],
      originalOptions: [],
      unavailable: true,
    };
  }
}
