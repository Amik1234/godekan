import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { DuelArena } from "@/components/DuelArena";
import { extractRelationId } from "@/lib/contests/rules";
import { getDuelById } from "@/lib/duels/queries";

export const dynamic = "force-dynamic";

interface DuelDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function DuelDetailPage({ params }: DuelDetailPageProps) {
  const { id } = await params;

  let user: Record<string, unknown> | null = null;
  try {
    const payload = await getPayload({ config: configPromise });
    const reqHeaders = await headers();
    const authResult = await payload.auth({ headers: reqHeaders });
    user = (authResult.user as unknown as Record<string, unknown>) ?? null;
  } catch {
    user = null;
  }

  const { duel, votes, unavailable } = await getDuelById(id, user);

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

  if (!duel) {
    notFound();
  }

  const viewerId = extractRelationId(user);
  const currentUserId =
    viewerId !== null && viewerId !== undefined ? String(viewerId) : null;

  return (
    <DuelArena
      duel={duel}
      votes={votes}
      currentUserId={currentUserId}
      isAuthenticated={Boolean(user)}
    />
  );
}
