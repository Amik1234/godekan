import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { DUEL_STATUSES, type DuelStatus } from "@/lib/duels/rules";
import { getTournamentBySlug } from "@/lib/tournaments/queries";
import {
  TOURNAMENT_FORMATS,
  TOURNAMENT_STATUSES,
  type TournamentFormat,
  type TournamentStatus,
} from "@/lib/tournaments/rules";

export const dynamic = "force-dynamic";

const FORMAT_LABELS: Record<TournamentFormat, string> = Object.fromEntries(
  TOURNAMENT_FORMATS.map((item) => [item.slug, item.label]),
) as Record<TournamentFormat, string>;

const STATUS_LABELS: Record<TournamentStatus, string> = Object.fromEntries(
  TOURNAMENT_STATUSES.map((item) => [item.slug, item.label]),
) as Record<TournamentStatus, string>;

const DUEL_STATUS_LABELS: Record<DuelStatus, string> = Object.fromEntries(
  DUEL_STATUSES.map((item) => [item.slug, item.label]),
) as Record<DuelStatus, string>;

interface TournamentDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function TournamentDetailPage({
  params,
}: TournamentDetailPageProps) {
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

  const { tournament, standings, unavailable } = await getTournamentBySlug(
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

  if (!tournament) {
    notFound();
  }

  return (
    <main>
      <div style={{ marginBottom: "1rem" }}>
        <Link href="/tournaments" className="godekan-pill">
          Ко всем турнирам
        </Link>
      </div>

      <header className="godekan-card" style={{ marginBottom: "1.5rem" }}>
        <div
          className="godekan-meta"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem 1rem",
            marginBottom: "0.5rem",
          }}
        >
          <span>{STATUS_LABELS[tournament.status]}</span>
          <span>Формат: {FORMAT_LABELS[tournament.format]}</span>
          <span>Команд: {tournament.teams.length}</span>
          <span>Дуэлей: {tournament.duels.length}</span>
        </div>

        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          {tournament.title}
        </h1>

        {tournament.description ? (
          <p style={{ margin: 0, color: "var(--ink-secondary)", lineHeight: 1.6 }}>
            {tournament.description}
          </p>
        ) : null}
      </header>

      <section className="godekan-card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.35rem" }}>
          Турнирная таблица
        </h2>

        {standings.length === 0 ? (
          <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
            Команды ещё не добавлены в турнир.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.95rem",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-stone)", textAlign: "left" }}>
                  <th style={{ padding: "0.5rem 0.4rem" }}>#</th>
                  <th style={{ padding: "0.5rem 0.4rem" }}>Команда</th>
                  <th style={{ padding: "0.5rem 0.4rem" }}>Игры</th>
                  <th style={{ padding: "0.5rem 0.4rem" }}>Победы</th>
                  <th style={{ padding: "0.5rem 0.4rem" }}>Ничьи</th>
                  <th style={{ padding: "0.5rem 0.4rem" }}>Поражения</th>
                  <th style={{ padding: "0.5rem 0.4rem" }}>Разница</th>
                  <th style={{ padding: "0.5rem 0.4rem" }}>Очки</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((row, index) => (
                  <tr
                    key={row.teamId}
                    style={{ borderBottom: "1px solid #eee6da" }}
                  >
                    <td style={{ padding: "0.5rem 0.4rem" }}>{index + 1}</td>
                    <td style={{ padding: "0.5rem 0.4rem", fontWeight: 600 }}>
                      {row.name}
                    </td>
                    <td style={{ padding: "0.5rem 0.4rem" }}>
                      {row.matchesPlayed}
                    </td>
                    <td style={{ padding: "0.5rem 0.4rem" }}>{row.wins}</td>
                    <td style={{ padding: "0.5rem 0.4rem" }}>{row.draws}</td>
                    <td style={{ padding: "0.5rem 0.4rem" }}>{row.losses}</td>
                    <td style={{ padding: "0.5rem 0.4rem" }}>
                      {row.winDiff > 0 ? `+${row.winDiff}` : row.winDiff}
                    </td>
                    <td style={{ padding: "0.5rem 0.4rem", fontWeight: 700 }}>
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="godekan-card" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.35rem" }}>
          Составы команд
        </h2>

        {tournament.teams.length === 0 ? (
          <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
            Список команд пока пуст.
          </p>
        ) : (
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "grid",
              gap: "0.75rem",
            }}
          >
            {tournament.teams.map((team) => (
              <li
                key={team.id}
                style={{
                  padding: "0.75rem",
                  border: "1px solid var(--border-stone)",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-card)",
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: "0.35rem" }}>
                  {team.name}
                </div>
                <div style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
                  Капитан: {team.captain ? team.captain.name : "Не назначен"}
                </div>
                {team.members.length > 0 ? (
                  <div style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginTop: "0.25rem" }}>
                    Участники:{" "}
                    {team.members.map((member) => member.name).join(", ")}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="godekan-card">
        <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.35rem" }}>
          Дуэли турнира
        </h2>

        {tournament.duels.length === 0 ? (
          <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
            Дуэли к этому турниру ещё не привязаны.
          </p>
        ) : (
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "grid",
              gap: "0.75rem",
            }}
          >
            {tournament.duels.map((duel) => (
              <li
                key={String(duel.id)}
                style={{
                  padding: "0.75rem",
                  border: "1px solid var(--border-stone)",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-card)",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <div>
                  <Link
                    href={`/duels/${duel.id}`}
                    style={{ fontWeight: 600, textDecoration: "none" }}
                  >
                    {duel.title}
                  </Link>
                  <div style={{ fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
                    {duel.challenger?.name ?? "Вызывающий"} против{" "}
                    {duel.opponent?.name ?? "Ожидает соперника"}
                  </div>
                </div>
                <span className="godekan-pill">
                  {DUEL_STATUS_LABELS[duel.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
