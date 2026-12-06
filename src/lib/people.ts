import { getPayload } from "payload";
import configPromise from "@payload-config";
import type { GodekanRank, UserRole } from "@/lib/access/roles";

export interface PersonProfile {
  id: string | number;
  name: string;
  slug: string;
  bio?: string | null;
  aulOrigin?: string | null;
  role: UserRole;
  rankTitle: GodekanRank | string;
}

function toPersonProfile(doc: Record<string, unknown>): PersonProfile {
  return {
    id: doc.id as string | number,
    name: typeof doc.name === "string" ? doc.name : "Без имени",
    slug: typeof doc.slug === "string" ? doc.slug : String(doc.id ?? ""),
    bio: typeof doc.bio === "string" ? doc.bio : null,
    aulOrigin: typeof doc.aulOrigin === "string" ? doc.aulOrigin : null,
    role: (typeof doc.role === "string" ? doc.role : "reader") as UserRole,
    rankTitle: typeof doc.rankTitle === "string" ? doc.rankTitle : "Путник",
  };
}

/**
 * Fetches all public profiles from the Users collection.
 * Returns an unavailable flag instead of throwing when the database is offline.
 */
export async function listPeople(): Promise<{
  people: PersonProfile[];
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const result = await payload.find({
      collection: "users",
      limit: 100,
      sort: "name",
      overrideAccess: false,
    });

    return {
      people: result.docs.map((doc) =>
        toPersonProfile(doc as unknown as Record<string, unknown>),
      ),
      unavailable: false,
    };
  } catch (error) {
    console.error("[people] Failed to list people from Payload:", error);
    return { people: [], unavailable: true };
  }
}

/**
 * Fetches a single public profile by slug from the Users collection.
 * Returns an unavailable flag instead of throwing when the database is offline.
 */
export async function findPersonBySlug(slug: string): Promise<{
  person: PersonProfile | null;
  unavailable: boolean;
}> {
  try {
    const payload = await getPayload({ config: configPromise });
    const result = await payload.find({
      collection: "users",
      where: {
        slug: {
          equals: slug,
        },
      },
      limit: 1,
      overrideAccess: false,
    });

    const doc = result.docs[0];
    if (!doc) {
      return { person: null, unavailable: false };
    }

    return {
      person: toPersonProfile(doc as unknown as Record<string, unknown>),
      unavailable: false,
    };
  } catch (error) {
    console.error(`[people] Failed to find person by slug "${slug}":`, error);
    return { person: null, unavailable: true };
  }
}
