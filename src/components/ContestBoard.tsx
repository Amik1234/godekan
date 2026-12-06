"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  ContestItem,
  ContestStandingItem,
  ProjectedContestEntry,
} from "@/lib/contests/queries";
import {
  CONTEST_GENRES,
  CONTEST_STAGES,
  formatContestDate,
} from "@/lib/contests/rules";
import { LANGUAGE_LABELS, LANGUAGES, type LanguageSlug } from "@/lib/languages";

interface ContestBoardProps {
  contest: ContestItem;
  initialEntries: ProjectedContestEntry[];
  standings: ContestStandingItem[];
  isAuthenticated: boolean;
  canSubmit: boolean;
  isModerator: boolean;
}

const STAGE_LABELS: Record<ContestItem["stage"], string> = Object.fromEntries(
  CONTEST_STAGES.map((stage) => [stage.slug, stage.label]),
) as Record<ContestItem["stage"], string>;

const GENRE_LABELS: Record<ContestItem["genre"], string> = Object.fromEntries(
  CONTEST_GENRES.map((genre) => [genre.slug, genre.label]),
) as Record<ContestItem["genre"], string>;

function getLanguageLabel(slug: string): string {
  if (slug === "all") return "Все языки";
  return LANGUAGE_LABELS[slug as LanguageSlug] ?? slug;
}

export function ContestBoard({
  contest,
  initialEntries,
  standings,
  isAuthenticated,
  canSubmit,
  isModerator,
}: ContestBoardProps) {
  const router = useRouter();
  const [entries, setEntries] = useState<ProjectedContestEntry[]>(initialEntries);

  const defaultLanguage =
    contest.language !== "all" &&
    LANGUAGES.some((lang) => lang.slug === contest.language)
      ? contest.language
      : "russian";

  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState(defaultLanguage);
  const [body, setBody] = useState("");
  const [submitPending, setSubmitPending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const [voteScores, setVoteScores] = useState<Record<string, number>>({});
  const [voteReviews, setVoteReviews] = useState<Record<string, string>>({});
  const [votePendingId, setVotePendingId] = useState<string | null>(null);
  const [voteErrors, setVoteErrors] = useState<Record<string, string>>({});

  const submissionsDate = formatContestDate(contest.submissionsDeadline);
  const votingDate = formatContestDate(contest.votingDeadline);

  async function handleEntrySubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!title.trim() || !body.trim()) {
      setSubmitError("Укажите название и текст работы.");
      return;
    }

    setSubmitPending(true);
    try {
      const response = await fetch(`/api/contests/${contest.id}/entries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          language,
          body: body.trim(),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        entry?: {
          id: string | number;
          title: string;
          body: string;
          language: string;
        };
      };

      if (!response.ok || !data.entry) {
        setSubmitError(data.error ?? "Не удалось подать работу на конкурс.");
        return;
      }

      const createdEntry: ProjectedContestEntry = {
        id: data.entry.id,
        title: data.entry.title,
        body: data.entry.body,
        language: data.entry.language,
        author: null,
        isOwnEntry: true,
        myVote: null,
        reviews: [],
        avgScore: null,
        voteCount: null,
      };

      setEntries((prev) => [...prev, createdEntry]);
      setTitle("");
      setBody("");
      setSubmitSuccess("Работа принята на конкурс.");
      router.refresh();
    } catch {
      setSubmitError("Ошибка соединения при отправке работы.");
    } finally {
      setSubmitPending(false);
    }
  }

  async function handleVoteSubmit(entryId: string | number, event: FormEvent) {
    event.preventDefault();
    const key = String(entryId);
    const score = voteScores[key] ?? 8;
    const reviewText = (voteReviews[key] ?? "").trim();

    setVoteErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setVotePendingId(key);

    try {
      const response = await fetch(`/api/contests/${contest.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entryId,
          score,
          reviewText: reviewText || undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        vote?: {
          id: string | number;
          entryId: string | number;
          score: number;
          reviewText: string | null;
        };
      };

      if (!response.ok || !data.vote) {
        setVoteErrors((prev) => ({
          ...prev,
          [key]: data.error ?? "Не удалось сохранить голос.",
        }));
        return;
      }

      const savedVote = data.vote;
      setEntries((prev) =>
        prev.map((item) => {
          if (String(item.id) !== key) return item;
          const nextReviews = savedVote.reviewText
            ? [
                ...item.reviews,
                {
                  id: savedVote.id,
                  voterId: "me",
                  voterName: "Вы",
                  score: savedVote.score,
                  reviewText: savedVote.reviewText,
                },
              ]
            : item.reviews;
          return {
            ...item,
            myVote: {
              score: savedVote.score,
              reviewText: savedVote.reviewText,
            },
            reviews: nextReviews,
          };
        }),
      );
      router.refresh();
    } catch {
      setVoteErrors((prev) => ({
        ...prev,
        [key]: "Ошибка соединения при отправке голоса.",
      }));
    } finally {
      setVotePendingId(null);
    }
  }

  return (
    <main>
      <div style={{ marginBottom: "1rem" }}>
        <Link href="/contests" className="godekan-pill">
          ← Все конкурсы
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
          <span>{STAGE_LABELS[contest.stage]}</span>
          <span>Жанр: {GENRE_LABELS[contest.genre]}</span>
          <span>Язык: {getLanguageLabel(contest.language)}</span>
          {submissionsDate ? <span>Приём до: {submissionsDate}</span> : null}
          {votingDate ? <span>Голосование до: {votingDate}</span> : null}
        </div>

        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          {contest.title}
        </h1>

        {contest.description ? (
          <p
            style={{
              margin: 0,
              color: "var(--ink-secondary)",
              whiteSpace: "pre-line",
            }}
          >
            {contest.description}
          </p>
        ) : null}
      </header>

      {contest.stage === "submissions" ? (
        <section className="godekan-card" style={{ marginBottom: "1.5rem" }}>
          <h2 style={{ fontSize: "1.3rem", margin: "0 0 0.75rem" }}>
            Подача работы
          </h2>

          {!isAuthenticated ? (
            <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
              <Link href="/login">Войдите</Link>, чтобы подать работу на конкурс.
            </p>
          ) : !canSubmit ? (
            <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
              Подавать работы на конкурс могут участники с ролью автора.
            </p>
          ) : (
            <form
              onSubmit={handleEntrySubmit}
              style={{ display: "grid", gap: "0.85rem" }}
            >
              <div>
                <label
                  htmlFor="entry-title"
                  style={{
                    display: "block",
                    marginBottom: "0.3rem",
                    fontSize: "0.92rem",
                  }}
                >
                  Название работы
                </label>
                <input
                  id="entry-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Утренний караван"
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    borderRadius: "6px",
                    border: "1px solid var(--border-stone)",
                    backgroundColor: "var(--bg-paper)",
                    fontSize: "0.95rem",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="entry-language"
                  style={{
                    display: "block",
                    marginBottom: "0.3rem",
                    fontSize: "0.92rem",
                  }}
                >
                  Язык произведения
                </label>
                <select
                  id="entry-language"
                  value={language}
                  disabled={contest.language !== "all"}
                  onChange={(e) => setLanguage(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    borderRadius: "6px",
                    border: "1px solid var(--border-stone)",
                    backgroundColor: "var(--bg-paper)",
                    fontSize: "0.95rem",
                  }}
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.slug} value={lang.slug}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="entry-body"
                  style={{
                    display: "block",
                    marginBottom: "0.3rem",
                    fontSize: "0.92rem",
                  }}
                >
                  Текст работы
                </label>
                <textarea
                  id="entry-body"
                  required
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Вставьте текст произведения..."
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.75rem",
                    borderRadius: "6px",
                    border: "1px solid var(--border-stone)",
                    backgroundColor: "var(--bg-paper)",
                    fontSize: "0.95rem",
                    resize: "vertical",
                  }}
                />
              </div>

              {submitError ? (
                <p style={{ margin: 0, color: "#8c2d23", fontSize: "0.9rem" }}>
                  {submitError}
                </p>
              ) : null}
              {submitSuccess ? (
                <p style={{ margin: 0, color: "#2d5a34", fontSize: "0.9rem" }}>
                  {submitSuccess}
                </p>
              ) : null}

              <div>
                <button
                  type="submit"
                  disabled={submitPending}
                  className="godekan-pill"
                  style={{ cursor: submitPending ? "wait" : "pointer" }}
                >
                  {submitPending ? "Отправка..." : "Отправить работу"}
                </button>
              </div>
            </form>
          )}
        </section>
      ) : null}

      {(contest.stage === "finished" || isModerator) && standings.length > 0 ? (
        <section className="godekan-card" style={{ marginBottom: "1.5rem" }}>
          <h2 style={{ fontSize: "1.3rem", margin: "0 0 0.75rem" }}>
            Итоговый рейтинг
          </h2>
          <ol style={{ margin: 0, paddingLeft: "1.25rem", display: "grid", gap: "0.4rem" }}>
            {standings.map((item) => (
              <li key={item.entryId}>
                <strong>{item.title}</strong>{" "}
                <span className="godekan-meta">
                  (средний балл: {item.avgScore}, голосов: {item.voteCount})
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section>
        <h2 style={{ fontSize: "1.35rem", margin: "0 0 0.85rem" }}>
          Конкурсные работы ({entries.length})
        </h2>

        {entries.length === 0 ? (
          <div className="godekan-card">
            <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
              Пока нет поданных работ.
            </p>
          </div>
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
            {entries.map((entry, index) => {
              const key = String(entry.id);
              const selectedScore = voteScores[key] ?? 8;
              const reviewValue = voteReviews[key] ?? "";
              const voteError = voteErrors[key];
              const isVotingPending = votePendingId === key;

              const authorObj =
                entry.author && typeof entry.author === "object"
                  ? entry.author
                  : null;

              return (
                <li key={key} className="godekan-card">
                  <div
                    className="godekan-meta"
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.5rem 1rem",
                      marginBottom: "0.4rem",
                    }}
                  >
                    <span>Работа #{index + 1}</span>
                    <span>Язык: {getLanguageLabel(entry.language)}</span>
                    {authorObj ? (
                      <span>
                        Автор:{" "}
                        {authorObj.slug ? (
                          <Link href={`/people/${authorObj.slug}`}>
                            {authorObj.name}
                          </Link>
                        ) : (
                          authorObj.name
                        )}
                      </span>
                    ) : (
                      <span>Автор скрыт до подведения итогов</span>
                    )}
                    {entry.avgScore !== null && entry.voteCount !== null ? (
                      <span>
                        Средний балл: {entry.avgScore} (голосов: {entry.voteCount})
                      </span>
                    ) : null}
                  </div>

                  <h3 style={{ margin: "0 0 0.6rem", fontSize: "1.25rem" }}>
                    {entry.title}
                  </h3>

                  <p
                    style={{
                      margin: "0 0 1rem",
                      color: "var(--ink-secondary)",
                      whiteSpace: "pre-line",
                    }}
                  >
                    {entry.body}
                  </p>

                  {contest.stage === "voting" ? (
                    <div
                      style={{
                        borderTop: "1px solid var(--border-stone)",
                        paddingTop: "0.85rem",
                      }}
                    >
                      {entry.myVote ? (
                        <div style={{ fontSize: "0.92rem", color: "#2d5a34" }}>
                          <strong>Ваша оценка: {entry.myVote.score} / 10</strong>
                          {entry.myVote.reviewText ? (
                            <p style={{ margin: "0.35rem 0 0", color: "var(--ink-secondary)" }}>
                              Ваш отзыв: {entry.myVote.reviewText}
                            </p>
                          ) : null}
                        </div>
                      ) : entry.isOwnEntry ? (
                        <p className="godekan-meta" style={{ margin: 0 }}>
                          Нельзя голосовать за собственную работу.
                        </p>
                      ) : !isAuthenticated ? (
                        <p className="godekan-meta" style={{ margin: 0 }}>
                          <Link href="/login">Войдите</Link>, чтобы оценить эту работу.
                        </p>
                      ) : (
                        <form
                          onSubmit={(e) => handleVoteSubmit(entry.id, e)}
                          style={{ display: "grid", gap: "0.65rem" }}
                        >
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "center",
                              gap: "0.5rem",
                            }}
                          >
                            <label
                              htmlFor={`score-${key}`}
                              style={{ fontSize: "0.9rem" }}
                            >
                              Оценка (1–10):
                            </label>
                            <select
                              id={`score-${key}`}
                              value={selectedScore}
                              onChange={(e) =>
                                setVoteScores((prev) => ({
                                  ...prev,
                                  [key]: Number(e.target.value),
                                }))
                              }
                              style={{
                                padding: "0.35rem 0.6rem",
                                borderRadius: "5px",
                                border: "1px solid var(--border-stone)",
                                backgroundColor: "var(--bg-paper)",
                              }}
                            >
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
                                <option key={val} value={val}>
                                  {val}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <textarea
                              rows={2}
                              value={reviewValue}
                              onChange={(e) =>
                                setVoteReviews((prev) => ({
                                  ...prev,
                                  [key]: e.target.value,
                                }))
                              }
                              placeholder="Короткий отзыв (необязательно)"
                              style={{
                                width: "100%",
                                padding: "0.5rem 0.7rem",
                                borderRadius: "6px",
                                border: "1px solid var(--border-stone)",
                                backgroundColor: "var(--bg-paper)",
                                fontSize: "0.9rem",
                              }}
                            />
                          </div>

                          {voteError ? (
                            <p
                              style={{
                                margin: 0,
                                color: "#8c2d23",
                                fontSize: "0.88rem",
                              }}
                            >
                              {voteError}
                            </p>
                          ) : null}

                          <div>
                            <button
                              type="submit"
                              disabled={isVotingPending}
                              className="godekan-reader-btn"
                            >
                              {isVotingPending ? "Сохранение..." : "Проголосовать"}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  ) : null}

                  {(contest.stage === "finished" || isModerator) &&
                  entry.reviews.length > 0 ? (
                    <div
                      style={{
                        borderTop: "1px solid var(--border-stone)",
                        paddingTop: "0.85rem",
                        marginTop: "0.5rem",
                      }}
                    >
                      <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.98rem" }}>
                        Отзывы ({entry.reviews.length})
                      </h4>
                      <ul
                        style={{
                          listStyle: "none",
                          padding: 0,
                          margin: 0,
                          display: "grid",
                          gap: "0.5rem",
                        }}
                      >
                        {entry.reviews.map((review, idx) => (
                          <li
                            key={review.id ? String(review.id) : `${key}-rev-${idx}`}
                            style={{
                              padding: "0.55rem 0.75rem",
                              borderRadius: "6px",
                              backgroundColor: "var(--bg-paper)",
                              border: "1px solid var(--border-stone)",
                            }}
                          >
                            <div
                              className="godekan-meta"
                              style={{ marginBottom: "0.2rem" }}
                            >
                              {review.voterName} · Оценка: {review.score} / 10
                            </div>
                            <p style={{ margin: 0, fontSize: "0.92rem" }}>
                              {review.reviewText}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
