import Link from "next/link";
import { listTournaments } from "@/lib/tournaments/queries";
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

export default async function TournamentsPage() {
  const { tournaments, unavailable } = await listTournaments();

  return (
    <main>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/duels-crest.jpg"
              alt="Герб командных турниров"
            />
          </div>
          <div>
            <p className="godekan-kicker">Командные состязания</p>
            <h1 className="godekan-h1" style={{ marginBottom: "0.35rem" }}>
              Командные турниры
            </h1>
            <p className="godekan-subtitle">
              Командные литературные состязания на основе дуэлей: круговые и на
              выбывание.
            </p>
          </div>
        </div>
      </header>

      {unavailable ? (
        <section className="godekan-card">
          <p style={{ margin: 0 }}>
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </section>
      ) : tournaments.length === 0 ? (
        <section className="godekan-card">
          <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
            Активных или завершённых турниров пока нет.
          </p>
        </section>
      ) : (
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            display: "grid",
            gap: "1rem",
          }}
        >
          {tournaments.map((tournament) => (
            <li key={String(tournament.id)} className="godekan-card">
              <div
                className="godekan-meta"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.5rem 1rem",
                  marginBottom: "0.4rem",
                }}
              >
                <span>{STATUS_LABELS[tournament.status]}</span>
                <span>Формат: {FORMAT_LABELS[tournament.format]}</span>
                <span>Команд: {tournament.teamCount}</span>
                <span>Дуэлей: {tournament.duelCount}</span>
              </div>

              <h2 style={{ margin: "0 0 0.45rem", fontSize: "1.35rem" }}>
                <Link
                  href={`/tournaments/${tournament.slug}`}
                  style={{ textDecoration: "none" }}
                >
                  {tournament.title}
                </Link>
              </h2>

              {tournament.description ? (
                <p style={{ margin: "0 0 0.75rem", color: "var(--ink-secondary)" }}>
                  {tournament.description}
                </p>
              ) : null}

              <Link
                href={`/tournaments/${tournament.slug}`}
                className="godekan-pill"
              >
                Открыть турнир
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
