import config from "@payload-config";
import { headers } from "next/headers";
import { getPayload } from "payload";
import { canPublishWork, getUserRole, type UserRole } from "@/lib/access/roles";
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
}

export interface CabinetWorkItem {
  id: string;
  title: string;
  slug: string;
  body: string;
  genre: WorkGenre;
  language: LanguageSlug;
  status: WorkStatus;
}

export interface CabinetDataResult {
  user: CabinetUser | null;
  works: CabinetWorkItem[];
  unavailable: boolean;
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
      return { user: null, works: [], unavailable: false };
    }

    const rec = user as unknown as Record<string, unknown>;
    const role = getUserRole(user) ?? "reader";

    const cabinetUser: CabinetUser = {
      id: String(user.id),
      name: typeof rec.name === "string" ? rec.name : "Участник",
      slug: typeof rec.slug === "string" ? rec.slug : "",
      bio: typeof rec.bio === "string" ? rec.bio : "",
      aulOrigin: typeof rec.aulOrigin === "string" ? rec.aulOrigin : "",
      role,
      rankTitle: typeof rec.rankTitle === "string" ? rec.rankTitle : "Путник",
      canPublish: canPublishWork(role),
    };

    const worksRes = await payload.find({
      collection: "works",
      where: { author: { equals: user.id } },
      sort: "-updatedAt",
      limit: 100,
      depth: 0,
      user,
      overrideAccess: false,
    });

    const works: CabinetWorkItem[] = worksRes.docs.map((doc) => {
      const w = doc as unknown as Record<string, unknown>;
      return {
        id: String(w.id ?? ""),
        title: typeof w.title === "string" ? w.title : "",
        slug: typeof w.slug === "string" ? w.slug : "",
        body: typeof w.body === "string" ? w.body : "",
        genre: (typeof w.genre === "string" ? w.genre : "prose") as WorkGenre,
        language: (typeof w.language === "string" ? w.language : "russian") as LanguageSlug,
        status: (typeof w.status === "string" ? w.status : "draft") as WorkStatus,
      };
    });

    return { user: cabinetUser, works, unavailable: false };
  } catch (error) {
    console.error("Failed to load cabinet data:", error);
    return { user: null, works: [], unavailable: true };
  }
}
