import type { MetadataRoute } from "next";
import { listContests } from "@/lib/contests/queries";
import { listPublishedIssues } from "@/lib/journal/queries";
import { listPeople } from "@/lib/people";
import { listPublishedWorks } from "@/lib/works";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );

  const staticPaths = [
    "",
    "/works",
    "/journal",
    "/top",
    "/contests",
    "/duels",
    "/tournaments",
    "/nominations",
    "/honor-board",
    "/hall-of-fame",
    "/posts",
    "/news",
    "/poster",
    "/people",
    "/search",
    "/about",
    "/privacy",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${baseUrl}${p}`,
    changeFrequency: "daily",
    priority: p === "" ? 1 : 0.7,
  }));

  try {
    const [worksRes, issuesRes, contestsRes, peopleRes] = await Promise.all([
      listPublishedWorks(),
      listPublishedIssues(50),
      listContests(),
      listPeople(),
    ]);

    for (const w of worksRes.works) {
      entries.push({ url: `${baseUrl}/works/${w.slug}`, changeFrequency: "weekly", priority: 0.8 });
    }
    for (const iss of issuesRes.issues) {
      entries.push({ url: `${baseUrl}/journal/${iss.slug}`, changeFrequency: "monthly", priority: 0.8 });
    }
    for (const c of contestsRes.contests) {
      entries.push({ url: `${baseUrl}/contests/${c.slug}`, changeFrequency: "daily", priority: 0.7 });
    }
    for (const p of peopleRes.people) {
      if (p.slug) {
        entries.push({ url: `${baseUrl}/people/${p.slug}`, changeFrequency: "weekly", priority: 0.6 });
      }
    }
  } catch {
    // Fallback to static paths if database is unavailable.
  }

  return entries;
}
