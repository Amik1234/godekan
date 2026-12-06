import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { ContestBoard } from "@/components/ContestBoard";
import { canPublishWork, getUserRole, isModeratorOrAdmin } from "@/lib/access/roles";
import { getContestDetailBySlug } from "@/lib/contests/queries";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface ContestDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ContestDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { contest } = await getContestDetailBySlug(slug);

  if (!contest) {
    return {
      title: "Конкурс | Бумажный годекан",
    };
  }

  const description = contest.description
    ? contest.description.slice(0, 160).trim()
    : `Литературный конкурс «${contest.title}» в Бумажном годекане.`;

  return {
    title: `${contest.title} | Бумажный годекан`,
    description,
    openGraph: {
      title: contest.title,
      description,
      type: "article",
    },
  };
}

export default async function ContestDetailPage({ params }: ContestDetailPageProps) {
  const { slug } = await params;

  let user: Record<string, unknown> | null = null;
  try {
    const payload = await getPayload({ config: configPromise });
    const reqHeaders = await headers();
    const authResult = await payload.auth({ headers: reqHeaders });
    user = (authResult.user as unknown as Record<string, unknown>) ?? null;
  } catch {
    user = null;
  }

  const { contest, entries, standings, unavailable } = await getContestDetailBySlug(
    slug,
    user,
  );

  if (unavailable) {
    return (
      <main>
        <section className="godekan-card">
          <p style={{ margin: 0 }}>
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </section>
      </main>
    );
  }

  if (!contest) {
    notFound();
  }

  const role = getUserRole(user);
  const isAuthenticated = Boolean(user);
  const canSubmit = Boolean(role && canPublishWork(role));
  const isModerator = isModeratorOrAdmin(role);

  return (
    <ContestBoard
      contest={contest}
      initialEntries={entries}
      standings={standings}
      isAuthenticated={isAuthenticated}
      canSubmit={canSubmit}
      isModerator={isModerator}
    />
  );
}
