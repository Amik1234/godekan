import Link from "next/link";
import { getHallOfFame } from "@/lib/duels/queries";
import { listNominations } from "@/lib/nominations/queries";

export const dynamic = "force-dynamic";

export default async function HonorBoardPage() {
  const [nominationsRes, hallRes] = await Promise.all([
    listNominations(),
    getHallOfFame(),
  ]);

  const unavailable = nominationsRes.unavailable && hallRes.unavailable;
  const winners = nominationsRes.years.flatMap((y) =>
    y.nominations.flatMap((n) =>
      n.nominees
        .filter((m) => m.isWinner)
        .map((m) => ({
          key: `${n.id}-${m.id}`,
          year: y.year,
          nominationTitle: n.title,
          ...m,
        })),
    ),
  );

  return (
    <main className="godekan-container" style={{ paddingBlock: "2rem" }}>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "72px", height: "72px" }}>
            <img
              src="/images/top-trophy.jpg"
              alt="Кубачинская чаша почёта"
            />
          </div>
          <div>
            <p className="godekan-kicker">Заслуженные авторы клуба</p>
            <h1 className="godekan-h1">Доска почета</h1>
            <p className="godekan-subtitle">
              Лауреаты ежегодных премий «Бумажного годекана» и мастера дуэльного слова.
            </p>
          </div>
        </div>
      </header>

      {unavailable ? (
        <div className="godekan-card">
          <p className="godekan-muted">
            База данных временно недоступна. Попробуйте обновить страницу позже.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "2rem" }}>
          <section className="godekan-card">
            <h2 style={{ marginBottom: "0.75rem" }}>Лауреаты ежегодных номинаций</h2>
            {winners.length === 0 ? (
              <p className="godekan-muted">Лауреаты премий пока не объявлены.</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
                {winners.map((w) => (
                  <li key={w.key}>
                    <strong>{w.year} · {w.nominationTitle}:</strong>{" "}
                    {w.authorSlug ? (
                      <Link href={`/people/${w.authorSlug}`} className="godekan-link">
                        {w.authorName}
                      </Link>
                    ) : (
                      w.authorName
                    )}
                    {w.workTitle && w.workSlug && (
                      <>
                        {" "}
                        (<Link href={`/works/${w.workSlug}`} className="godekan-link">{w.workTitle}</Link>)
                      </>
                    )}
                    {w.citation && <span className="godekan-muted"> – {w.citation}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="godekan-card">
            <h2 style={{ marginBottom: "0.75rem" }}>Аксакалы и лидеры дуэлей</h2>
            {hallRes.leaderboard.length === 0 ? (
              <p className="godekan-muted">Рейтинг дуэлянтов пока пуст.</p>
            ) : (
              <ol style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.5rem" }}>
                {hallRes.leaderboard.slice(0, 10).map((entry) => (
                  <li key={entry.userId}>
                    {entry.slug ? (
                      <Link href={`/people/${entry.slug}`} className="godekan-link">
                        {entry.name}
                      </Link>
                    ) : (
                      entry.name
                    )}{" "}
                    <span className="godekan-muted">
                      – {entry.rank} ({entry.points} очк., побед: {entry.wins})
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
