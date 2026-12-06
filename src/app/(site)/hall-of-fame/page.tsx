import Link from "next/link";
import { CONTEST_GENRES } from "@/lib/contests/rules";
import { getHallOfFame } from "@/lib/duels/queries";

export const dynamic = "force-dynamic";

const GENRE_LABELS: Record<"prose" | "poetry", string> = Object.fromEntries(
  CONTEST_GENRES.map((genre) => [genre.slug, genre.label]),
) as Record<"prose" | "poetry", string>;

export default async function HallOfFamePage() {
  const { leaderboard, contestChampions, unavailable } = await getHallOfFame();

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
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/hall-eagles.jpg"
              alt="Горный орёл Зала славы"
            />
          </div>
          <div>
            <p className="godekan-kicker">Почёт и звания</p>
            <h1 className="godekan-h1" style={{ marginBottom: "0.35rem" }}>
              Зал славы Годекана
            </h1>
            <p className="godekan-subtitle">
              Ранги мастеров слова, призёры литературных дуэлей и победители конкурсов.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link href="/duels" className="godekan-btn">
            Арена дуэлей
          </Link>
          <Link href="/contests" className="godekan-btn">
            Конкурсы
          </Link>
        </div>
      </header>

      {unavailable ? (
        <section className="godekan-card">
          <p style={{ margin: 0 }}>
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </section>
      ) : (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <section className="godekan-card">
            <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.35rem" }}>
              Ранги и лидеры дуэлей
            </h2>

            {leaderboard.length === 0 ? (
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
                      <th style={{ padding: "0.5rem" }}>Ранг Годекана</th>
                      <th style={{ padding: "0.5rem" }}>Дуэлей</th>
                      <th style={{ padding: "0.5rem" }}>Победы</th>
                      <th style={{ padding: "0.5rem" }}>Ничьи</th>
                      <th style={{ padding: "0.5rem" }}>Очки</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((entry, index) => (
                      <tr
                        key={entry.userId}
                        style={{ borderBottom: "1px solid #efe8dd" }}
                      >
                        <td style={{ padding: "0.5rem" }}>{index + 1}</td>
                        <td style={{ padding: "0.5rem" }}>
                          {entry.slug ? (
                            <Link href={`/people/${entry.slug}`}>
                              {entry.name}
                            </Link>
                          ) : (
                            entry.name
                          )}
                        </td>
                        <td style={{ padding: "0.5rem" }}>{entry.rank}</td>
                        <td style={{ padding: "0.5rem" }}>{entry.duelsPlayed}</td>
                        <td style={{ padding: "0.5rem" }}>{entry.wins}</td>
                        <td style={{ padding: "0.5rem" }}>{entry.draws}</td>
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

          <section className="godekan-card">
            <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.35rem" }}>
              Победители конкурсов
            </h2>

            {contestChampions.length === 0 ? (
              <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
                Завершённых конкурсов пока нет.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "1rem" }}>
                {contestChampions.map((contest) => (
                  <article
                    key={String(contest.id)}
                    style={{
                      padding: "0.85rem",
                      border: "1px solid #efe8dd",
                      borderRadius: "8px",
                    }}
                  >
                    <div
                      className="godekan-meta"
                      style={{ marginBottom: "0.35rem" }}
                    >
                      <span>Жанр: {GENRE_LABELS[contest.genre]}</span>
                    </div>
                    <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.15rem" }}>
                      <Link href={`/contests/${contest.slug}`}>
                        {contest.title}
                      </Link>
                    </h3>

                    {contest.winners.length === 0 ? (
                      <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
                        Итоги по работам пока не сформированы.
                      </p>
                    ) : (
                      <ol style={{ margin: 0, paddingLeft: "1.25rem" }}>
                        {contest.winners.map((winner) => (
                          <li key={winner.entryId} style={{ marginBottom: "0.25rem" }}>
                            <strong>{winner.title}</strong>
                            {" · "}
                            {winner.author?.slug ? (
                              <Link href={`/people/${winner.author.slug}`}>
                                {winner.author.name}
                              </Link>
                            ) : (
                              winner.author?.name ?? "Участник годекана"
                            )}
                            {" · "}
                            <span>
                              средний балл {winner.avgScore} ({winner.voteCount} оц.)
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
