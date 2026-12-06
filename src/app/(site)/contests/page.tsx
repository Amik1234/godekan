import Link from "next/link";
import { formatContestDate, listContests } from "@/lib/contests/queries";
import { CONTEST_GENRES, CONTEST_STAGES, type ContestStage } from "@/lib/contests/rules";
import { LANGUAGE_LABELS, type LanguageSlug } from "@/lib/languages";

export const dynamic = "force-dynamic";

const STAGE_LABELS: Record<ContestStage, string> = Object.fromEntries(
  CONTEST_STAGES.map((stage) => [stage.slug, stage.label]),
) as Record<ContestStage, string>;

const GENRE_LABELS: Record<"prose" | "poetry", string> = Object.fromEntries(
  CONTEST_GENRES.map((genre) => [genre.slug, genre.label]),
) as Record<"prose" | "poetry", string>;

function getLanguageLabel(slug: string): string {
  if (slug === "all") return "Все языки";
  return LANGUAGE_LABELS[slug as LanguageSlug] ?? slug;
}

export default async function ContestsPage() {
  const { contests, unavailable } = await listContests();

  return (
    <main>
      <header className="godekan-hero" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div className="godekan-vignette" style={{ width: "68px", height: "68px" }}>
            <img
              src="/images/contests-laurel.jpg"
              alt="Виньетка литературных конкурсов"
            />
          </div>
          <div>
            <h1 className="godekan-h1" style={{ marginBottom: "0.35rem" }}>
              Литературные конкурсы
            </h1>
            <p className="godekan-subtitle">
              Слепые конкурсы прозы и поэзии: имена авторов открываются только после подведения итогов.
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
      ) : contests.length === 0 ? (
        <section className="godekan-card">
          <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
            Активных или завершённых конкурсов пока нет.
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
          {contests.map((contest) => {
            const submissionsDate = formatContestDate(contest.submissionsDeadline);
            const votingDate = formatContestDate(contest.votingDeadline);

            return (
              <li key={String(contest.id)} className="godekan-card">
                <div
                  className="godekan-meta"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.5rem 1rem",
                    marginBottom: "0.4rem",
                  }}
                >
                  <span>{STAGE_LABELS[contest.stage]}</span>
                  <span>Жанр: {GENRE_LABELS[contest.genre]}</span>
                  <span>Язык: {getLanguageLabel(contest.language)}</span>
                  {submissionsDate ? <span>Приём до: {submissionsDate}</span> : null}
                  {votingDate ? <span>Голосование до: {votingDate}</span> : null}
                </div>

                <h2 style={{ margin: "0 0 0.45rem", fontSize: "1.35rem" }}>
                  <Link
                    href={`/contests/${contest.slug}`}
                    style={{ textDecoration: "none" }}
                  >
                    {contest.title}
                  </Link>
                </h2>

                {contest.description ? (
                  <p style={{ margin: "0 0 0.75rem", color: "var(--ink-secondary)" }}>
                    {contest.description}
                  </p>
                ) : null}

                <Link href={`/contests/${contest.slug}`} className="godekan-pill">
                  Перейти к конкурсу
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
