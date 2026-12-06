import { headers } from "next/headers";
import Link from "next/link";
import { getPayload } from "payload";
import configPromise from "@payload-config";
import { DuelChallengeForm } from "@/components/DuelArena";
import {
  formatDuelDate,
  getDuelLeaderboard,
  listDuels,
} from "@/lib/duels/queries";
import {
  DUEL_GENRES,
  DUEL_STATUSES,
  isDuelStatus,
  type DuelGenre,
  type DuelStatus,
} from "@/lib/duels/rules";
import { LANGUAGE_LABELS, type LanguageSlug } from "@/lib/languages";

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<DuelStatus, string> = Object.fromEntries(
  DUEL_STATUSES.map((item) => [item.slug, item.label]),
) as Record<DuelStatus, string>;

const GENRE_LABELS: Record<DuelGenre, string> = Object.fromEntries(
  DUEL_GENRES.map((item) => [item.slug, item.label]),
) as Record<DuelGenre, string>;

interface DuelsPageProps {
  searchParams: Promise<{ page?: string; status?: string }>;
}

function buildDuelsHref(page: number, status?: DuelStatus): string {
  const params = new URLSearchParams();
  if (status) {
    params.set("status", status);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const query = params.toString();
  return query ? `/duels?${query}` : "/duels";
}

export default async function DuelsPage({ searchParams }: DuelsPageProps) {
  const { page: rawPage, status: rawStatus } = await searchParams;
  const page = Math.max(1, Number(rawPage) || 1);
  const activeStatus: DuelStatus | undefined = isDuelStatus(rawStatus)
    ? rawStatus
    : undefined;

  let isAuthenticated = false;
  try {
    const payload = await getPayload({ config: configPromise });
    const reqHeaders = await headers();
    const authResult = await payload.auth({ headers: reqHeaders });
    isAuthenticated = Boolean(authResult.user);
  } catch {
    isAuthenticated = false;
  }

  const [duelsResult, leaderboardResult] = await Promise.all([
    listDuels({ page, limit: 12, status: activeStatus }),
    getDuelLeaderboard({ page: 1, limit: 20 }),
  ]);

  return (
    <main>
      <header
        className="godekan-hero"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "68px", height: "68px" }}>
            <img
              src="/images/duels-crest.jpg"
              alt="Герб арены дуэлей"
            />
          </div>
          <div>
            <h1 className="godekan-h1" style={{ marginBottom: "0.35rem" }}>
              Арена литературных дуэлей
            </h1>
            <p className="godekan-subtitle">
              Открытые вызовы, состязания на заданную тему и читательское голосование.
            </p>
          </div>
        </div>
        <Link href="/hall-of-fame" className="godekan-btn">
          Зал славы и ранги
        </Link>
      </header>

      <DuelChallengeForm isAuthenticated={isAuthenticated} />

      <nav
        aria-label="Фильтр дуэлей по статусу"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "1.25rem",
        }}
      >
        <Link
          href="/duels"
          style={{
            padding: "0.35rem 0.75rem",
            borderRadius: "6px",
            border: "1px solid var(--border-stone)",
            backgroundColor: !activeStatus ? "var(--ink-primary)" : "var(--bg-card)",
            color: !activeStatus ? "var(--bg-card)" : "var(--ink-primary)",
            textDecoration: "none",
            fontSize: "0.9rem",
          }}
        >
          Все
        </Link>
        {DUEL_STATUSES.map((item) => {
          const isActive = activeStatus === item.slug;
          return (
            <Link
              key={item.slug}
              href={buildDuelsHref(1, item.slug)}
              style={{
                padding: "0.35rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
                backgroundColor: isActive ? "var(--ink-primary)" : "var(--bg-card)",
                color: isActive ? "var(--bg-card)" : "var(--ink-primary)",
                textDecoration: "none",
                fontSize: "0.9rem",
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {duelsResult.unavailable ? (
        <section className="godekan-card" style={{ marginBottom: "1.5rem" }}>
          <p style={{ margin: 0 }}>
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </section>
      ) : duelsResult.duels.length === 0 ? (
        <section className="godekan-card" style={{ marginBottom: "1.5rem" }}>
          <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
            Дуэлей по выбранному фильтру пока нет.
          </p>
        </section>
      ) : (
        <>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: "0 0 1.25rem",
              display: "grid",
              gap: "1rem",
            }}
          >
            {duelsResult.duels.map((duel) => {
              const deadline = formatDuelDate(duel.submissionDeadline);
              const languageLabel =
                LANGUAGE_LABELS[duel.language as LanguageSlug] ?? duel.language;

              return (
                <li key={String(duel.id)} className="godekan-card">
                  <div
                    className="godekan-meta"
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.5rem 1rem",
                      marginBottom: "0.4rem",
                    }}
                  >
                    <span>{STATUS_LABELS[duel.status]}</span>
                    <span>Жанр: {GENRE_LABELS[duel.genre]}</span>
                    <span>Язык: {languageLabel}</span>
                    {deadline ? <span>Тексты до: {deadline}</span> : null}
                  </div>

                  <h2 style={{ margin: "0 0 0.45rem", fontSize: "1.3rem" }}>
                    <Link
                      href={`/duels/${duel.id}`}
                      style={{ textDecoration: "none" }}
                    >
                      {duel.title}
                    </Link>
                  </h2>

                  <p style={{ margin: "0 0 0.5rem", color: "var(--ink-secondary)" }}>
                    {duel.challenger?.name ?? "Инициатор"} против{" "}
                    {duel.opponent?.name ?? "ожидаемого соперника"}
                  </p>

                  {duel.topic ? (
                    <p style={{ margin: "0 0 0.75rem", color: "var(--ink-secondary)" }}>
                      Тема: {duel.topic}
                    </p>
                  ) : null}

                  <Link href={`/duels/${duel.id}`} className="godekan-pill">
                    Открыть арену дуэли
                  </Link>
                </li>
              );
            })}
          </ul>

          {duelsResult.totalPages > 1 ? (
            <nav
              aria-label="Страницы дуэлей"
              style={{
                display: "flex",
                gap: "0.5rem",
                marginBottom: "1.5rem",
              }}
            >
              {duelsResult.page > 1 ? (
                <Link
                  href={buildDuelsHref(duelsResult.page - 1, activeStatus)}
                  className="godekan-pill"
                >
                  Назад
                </Link>
              ) : null}
              <span className="godekan-meta" style={{ alignSelf: "center" }}>
                Страница {duelsResult.page} из {duelsResult.totalPages}
              </span>
              {duelsResult.page < duelsResult.totalPages ? (
                <Link
                  href={buildDuelsHref(duelsResult.page + 1, activeStatus)}
                  className="godekan-pill"
                >
                  Вперёд
                </Link>
              ) : null}
            </nav>
          ) : null}
        </>
      )}

      <section className="godekan-card">
        <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.35rem" }}>
          Турнирная таблица дуэлей
        </h2>

        {leaderboardResult.unavailable ? (
          <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
            Таблица временно недоступна.
          </p>
        ) : leaderboardResult.entries.length === 0 ? (
          <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
            Завершённых дуэлей пока нет.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-stone)" }}>
                  <th style={{ padding: "0.5rem" }}>Место</th>
                  <th style={{ padding: "0.5rem" }}>Автор</th>
                  <th style={{ padding: "0.5rem" }}>Ранг</th>
                  <th style={{ padding: "0.5rem" }}>Победы</th>
                  <th style={{ padding: "0.5rem" }}>Ничьи</th>
                  <th style={{ padding: "0.5rem" }}>Поражения</th>
                  <th style={{ padding: "0.5rem" }}>Очки</th>
                </tr>
              </thead>
              <tbody>
                {leaderboardResult.entries.map((entry, index) => (
                  <tr
                    key={entry.userId}
                    style={{ borderBottom: "1px solid #efe8dd" }}
                  >
                    <td style={{ padding: "0.5rem" }}>{index + 1}</td>
                    <td style={{ padding: "0.5rem" }}>
                      {entry.slug ? (
                        <Link href={`/people/${entry.slug}`}>{entry.name}</Link>
                      ) : (
                        entry.name
                      )}
                    </td>
                    <td style={{ padding: "0.5rem" }}>{entry.rank}</td>
                    <td style={{ padding: "0.5rem" }}>{entry.wins}</td>
                    <td style={{ padding: "0.5rem" }}>{entry.draws}</td>
                    <td style={{ padding: "0.5rem" }}>{entry.losses}</td>
                    <td style={{ padding: "0.5rem", fontWeight: 600 }}>
                      {entry.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
