"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  canAcceptDuel,
  canVoteInDuel,
  DUEL_GENRES,
  DUEL_STATUSES,
  formatDuelDate,
  isSubmissionExpired,
  type DuelGenre,
  type DuelStatus,
} from "@/lib/duels/rules";
import type { DuelItem, DuelVotesSummary } from "@/lib/duels/queries";
import { LANGUAGE_LABELS, LANGUAGES, type LanguageSlug } from "@/lib/languages";

const STATUS_LABELS: Record<DuelStatus, string> = Object.fromEntries(
  DUEL_STATUSES.map((item) => [item.slug, item.label]),
) as Record<DuelStatus, string>;

const GENRE_LABELS: Record<DuelGenre, string> = Object.fromEntries(
  DUEL_GENRES.map((item) => [item.slug, item.label]),
) as Record<DuelGenre, string>;

function getLanguageLabel(slug: string): string {
  return LANGUAGE_LABELS[slug as LanguageSlug] ?? slug;
}

interface DuelChallengeFormProps {
  isAuthenticated: boolean;
}

export function DuelChallengeForm({ isAuthenticated }: DuelChallengeFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [genre, setGenre] = useState<DuelGenre>("prose");
  const [language, setLanguage] = useState<string>("russian");
  const [submissionDeadline, setSubmissionDeadline] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Укажите название дуэли.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/duels/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          topic: topic.trim(),
          genre,
          language,
          submissionDeadline: submissionDeadline || undefined,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        duel?: { id?: string | number };
      };

      if (!response.ok) {
        setError(data.error ?? "Не удалось создать дуэль.");
        return;
      }

      setTitle("");
      setTopic("");
      setSubmissionDeadline("");

      if (data.duel?.id !== undefined) {
        router.push(`/duels/${data.duel.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setError("Ошибка сети при создании дуэли.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="godekan-card" style={{ marginBottom: "1.5rem" }}>
      <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.25rem" }}>
        Бросить вызов на дуэль
      </h2>

      {!isAuthenticated ? (
        <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
          <Link href="/login">Войдите в аккаунт</Link>, чтобы открыть новый вызов.
        </p>
      ) : (
        <form
          onSubmit={handleSubmit}
          style={{ display: "grid", gap: "0.75rem" }}
        >
          <div>
            <label
              htmlFor="duel-title"
              style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}
            >
              Название дуэли
            </label>
            <input
              id="duel-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Например: Ночной разговор у родника"
              style={{
                width: "100%",
                padding: "0.5rem 0.65rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="duel-topic"
              style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}
            >
              Предложенная тема (необязательно)
            </label>
            <textarea
              id="duel-topic"
              rows={2}
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="Опишите тему или ограничение для обоих участников"
              style={{
                width: "100%",
                padding: "0.5rem 0.65rem",
                borderRadius: "6px",
                border: "1px solid var(--border-stone)",
              }}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "0.75rem",
            }}
          >
            <div>
              <label
                htmlFor="duel-genre"
                style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}
              >
                Жанр
              </label>
              <select
                id="duel-genre"
                value={genre}
                onChange={(event) => setGenre(event.target.value as DuelGenre)}
                style={{
                  width: "100%",
                  padding: "0.5rem 0.65rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-stone)",
                }}
              >
                {DUEL_GENRES.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="duel-language"
                style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}
              >
                Язык
              </label>
              <select
                id="duel-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                style={{
                  width: "100%",
                  padding: "0.5rem 0.65rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-stone)",
                }}
              >
                {LANGUAGES.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="duel-deadline"
                style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}
              >
                Срок подачи текстов
              </label>
              <input
                id="duel-deadline"
                type="date"
                value={submissionDeadline}
                onChange={(event) => setSubmissionDeadline(event.target.value)}
                style={{
                  width: "100%",
                  padding: "0.5rem 0.65rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-stone)",
                }}
              />
            </div>
          </div>

          {error ? (
            <p style={{ margin: 0, color: "#9b1c1c", fontSize: "0.95rem" }}>
              {error}
            </p>
          ) : null}

          <div>
            <button
              type="submit"
              disabled={pending}
              className="godekan-pill"
              style={{
                cursor: pending ? "wait" : "pointer",
                backgroundColor: "var(--accent-indigo)",
                color: "var(--bg-card)",
                border: "none",
              }}
            >
              {pending ? "Создание..." : "Бросить вызов"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

interface DuelArenaProps {
  duel: DuelItem;
  votes: DuelVotesSummary;
  currentUserId: string | null;
  isAuthenticated: boolean;
}

export function DuelArena({
  duel,
  votes,
  currentUserId,
  isAuthenticated,
}: DuelArenaProps) {
  const router = useRouter();
  const challengerId = duel.challenger ? String(duel.challenger.id) : "";
  const opponentId = duel.opponent ? String(duel.opponent.id) : "";
  const isChallenger = Boolean(currentUserId && currentUserId === challengerId);
  const isOpponent = Boolean(currentUserId && opponentId && currentUserId === opponentId);
  const isParticipant = isChallenger || isOpponent;

  const initialOwnText = isChallenger
    ? duel.challengerText
    : isOpponent
      ? duel.opponentText
      : "";

  const [topicDraft, setTopicDraft] = useState(duel.topic);
  const [textDraft, setTextDraft] = useState(initialOwnText);
  const [actionPending, setActionPending] = useState(false);
  const [votePending, setVotePending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submissionDate = formatDuelDate(duel.submissionDeadline);
  const votingDate = formatDuelDate(duel.votingDeadline);
  const submissionExpired = Boolean(
    duel.submissionDeadline &&
      isSubmissionExpired(duel.submissionDeadline, new Date().toISOString()),
  );

  const canAccept = canAcceptDuel({
    challengerId,
    userId: currentUserId ?? "",
    status: duel.status,
  });

  const canVote =
    canVoteInDuel({
      userId: currentUserId ?? "",
      challengerId,
      opponentId,
      status: duel.status,
    }) && !votes.myVote;

  async function sendPatch(body: Record<string, unknown>, successMessage: string) {
    setError(null);
    setFeedback(null);
    setActionPending(true);
    try {
      const response = await fetch(`/api/duels/${duel.id}/action`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Не удалось выполнить действие.");
        return;
      }
      setFeedback(successMessage);
      router.refresh();
    } catch {
      setError("Ошибка сети при обновлении дуэли.");
    } finally {
      setActionPending(false);
    }
  }

  async function handleVote(side: "challenger" | "opponent") {
    setError(null);
    setFeedback(null);
    setVotePending(true);
    try {
      const response = await fetch(`/api/duels/${duel.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ side }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Не удалось сохранить голос.");
        return;
      }
      setFeedback("Ваш голос учтён.");
      router.refresh();
    } catch {
      setError("Ошибка сети при голосовании.");
    } finally {
      setVotePending(false);
    }
  }

  const agreedByCurrentUser = isChallenger
    ? duel.topicAgreedByChallenger
    : isOpponent
      ? duel.topicAgreedByOpponent
      : false;

  return (
    <main>
      <nav
        aria-label="Навигация дуэли"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <Link href="/duels" className="godekan-pill">
          ← Все дуэли
        </Link>
        <Link href="/hall-of-fame" className="godekan-pill">
          Зал славы
        </Link>
      </nav>

      <header className="godekan-card" style={{ marginBottom: "1.25rem" }}>
        <div
          className="godekan-meta"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem 1rem",
            marginBottom: "0.5rem",
          }}
        >
          <span>Статус: {STATUS_LABELS[duel.status]}</span>
          <span>Жанр: {GENRE_LABELS[duel.genre]}</span>
          <span>Язык: {getLanguageLabel(duel.language)}</span>
          {submissionDate ? <span>Тексты до: {submissionDate}</span> : null}
          {votingDate ? <span>Голосование до: {votingDate}</span> : null}
        </div>

        <h1 style={{ margin: "0 0 0.65rem", fontSize: "1.85rem" }}>
          {duel.title}
        </h1>

        <p style={{ margin: "0 0 0.5rem", color: "var(--ink-secondary)" }}>
          <strong>Инициатор:</strong> {duel.challenger?.name ?? "Не указан"}
          {" · "}
          <strong>Соперник:</strong> {duel.opponent?.name ?? "Ожидает соперника"}
        </p>

        {duel.status === "finished" && duel.winner ? (
          <p
            style={{
              margin: "0.75rem 0 0",
              padding: "0.65rem 0.85rem",
              borderRadius: "6px",
              backgroundColor: "#f3ece1",
              fontWeight: 600,
            }}
          >
            {duel.winner === "draw"
              ? "Итог дуэли: ничья (по 1 очку каждому участнику)."
              : duel.winner === "challenger"
                ? `Победитель дуэли: ${duel.challenger?.name ?? "Инициатор"} (+3 очка).`
                : `Победитель дуэли: ${duel.opponent?.name ?? "Соперник"} (+3 очка).`}
          </p>
        ) : null}
      </header>

      {error ? (
        <section
          className="godekan-card"
          style={{ marginBottom: "1rem", borderColor: "#9b1c1c", color: "#9b1c1c" }}
        >
          <p style={{ margin: 0 }}>{error}</p>
        </section>
      ) : null}

      {feedback ? (
        <section
          className="godekan-card"
          style={{ marginBottom: "1rem", borderColor: "#2d6a4f", color: "#2d6a4f" }}
        >
          <p style={{ margin: 0 }}>{feedback}</p>
        </section>
      ) : null}

      {duel.status === "open" ? (
        <section className="godekan-card" style={{ marginBottom: "1.25rem" }}>
          <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem" }}>
            Открытый вызов
          </h2>
          {canAccept ? (
            <button
              type="button"
              disabled={actionPending}
              onClick={() =>
                sendPatch({ action: "accept" }, "Вы приняли вызов на дуэль.")
              }
              className="godekan-pill"
              style={{
                cursor: actionPending ? "wait" : "pointer",
                backgroundColor: "var(--accent-indigo)",
                color: "var(--bg-card)",
                border: "none",
              }}
            >
              {actionPending ? "Обработка..." : "Принять вызов"}
            </button>
          ) : isChallenger ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
              <span style={{ color: "var(--ink-secondary)" }}>
                Ожидаем, пока другой автор примет ваш вызов.
              </span>
              <button
                type="button"
                disabled={actionPending}
                onClick={() =>
                  sendPatch({ action: "cancel" }, "Вызов отменён.")
                }
                className="godekan-pill"
                style={{ cursor: actionPending ? "wait" : "pointer" }}
              >
                Отменить вызов
              </button>
            </div>
          ) : !isAuthenticated ? (
            <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
              <Link href="/login">Войдите в аккаунт</Link>, чтобы принять этот вызов.
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="godekan-card" style={{ marginBottom: "1.25rem" }}>
        <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem" }}>Тема дуэли</h2>
        <p style={{ margin: "0 0 0.5rem", color: "var(--ink-secondary)" }}>
          {duel.topic ? duel.topic : "Тема пока не предложена."}
        </p>
        <p className="godekan-meta" style={{ margin: "0 0 0.75rem" }}>
          <span>
            Инициатор: {duel.topicAgreedByChallenger ? "согласен" : "ожидается"}
          </span>
          {" · "}
          <span>
            Соперник: {duel.topicAgreedByOpponent ? "согласен" : "ожидается"}
          </span>
        </p>

        {isParticipant && (duel.status === "open" || duel.status === "writing") ? (
          <div style={{ display: "grid", gap: "0.65rem" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              <input
                type="text"
                value={topicDraft}
                onChange={(event) => setTopicDraft(event.target.value)}
                placeholder="Предложить или уточнить тему дуэли"
                style={{
                  flex: "1 1 240px",
                  padding: "0.45rem 0.65rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-stone)",
                }}
              />
              <button
                type="button"
                disabled={actionPending}
                onClick={() =>
                  sendPatch(
                    { action: "propose_topic", topic: topicDraft },
                    "Тема обновлена.",
                  )
                }
                className="godekan-pill"
                style={{ cursor: actionPending ? "wait" : "pointer" }}
              >
                Предложить тему
              </button>
            </div>

            {duel.status === "writing" && duel.topic && !agreedByCurrentUser ? (
              <div>
                <button
                  type="button"
                  disabled={actionPending}
                  onClick={() =>
                    sendPatch(
                      { action: "agree_topic" },
                      "Вы согласовали тему дуэли.",
                    )
                  }
                  className="godekan-pill"
                  style={{
                    cursor: actionPending ? "wait" : "pointer",
                    backgroundColor: "var(--accent-indigo)",
                    color: "var(--bg-card)",
                    border: "none",
                  }}
                >
                  Согласовать тему
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {duel.status === "writing" ? (
        <section className="godekan-card" style={{ marginBottom: "1.25rem" }}>
          <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem" }}>
            Этап написания текстов
          </h2>
          <p className="godekan-meta" style={{ margin: "0 0 0.75rem" }}>
            <span>
              Текст инициатора: {duel.hasChallengerText ? "сдан" : "в работе"}
            </span>
            {" · "}
            <span>
              Текст соперника: {duel.hasOpponentText ? "сдан" : "в работе"}
            </span>
          </p>

          {isParticipant ? (
            submissionExpired ? (
              <p style={{ margin: 0, color: "#9b1c1c" }}>
                Срок подачи текста на дуэль истёк.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                <textarea
                  rows={8}
                  value={textDraft}
                  onChange={(event) => setTextDraft(event.target.value)}
                  placeholder="Напишите ваш конкурсный текст для дуэли"
                  style={{
                    width: "100%",
                    padding: "0.65rem",
                    borderRadius: "6px",
                    border: "1px solid var(--border-stone)",
                  }}
                />
                <div>
                  <button
                    type="button"
                    disabled={actionPending}
                    onClick={() =>
                      sendPatch(
                        { action: "submit_text", text: textDraft },
                        "Текст дуэли сохранён.",
                      )
                    }
                    className="godekan-pill"
                    style={{
                      cursor: actionPending ? "wait" : "pointer",
                      backgroundColor: "var(--accent-indigo)",
                      color: "var(--bg-card)",
                      border: "none",
                    }}
                  >
                    {actionPending ? "Сохранение..." : "Сдать текст"}
                  </button>
                </div>
              </div>
            )
          ) : (
            <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
              Тексты будут открыты для чтения и голосования после завершения этапа написания.
            </p>
          )}
        </section>
      ) : null}

      {duel.status === "voting" || duel.status === "finished" ? (
        <section style={{ marginBottom: "1.25rem" }}>
          <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.35rem" }}>
            Тексты дуэли и голосование
          </h2>

          {duel.status === "voting" ? (
            <div style={{ marginBottom: "0.75rem", color: "var(--ink-secondary)" }}>
              {votes.myVote ? (
                <p style={{ margin: 0 }}>
                  Ваш голос учтён: за{" "}
                  {votes.myVote === "challenger" ? "инициатора" : "соперника"}.
                </p>
              ) : isParticipant ? (
                <p style={{ margin: 0 }}>
                  Участники не могут голосовать в собственной дуэли.
                </p>
              ) : !isAuthenticated ? (
                <p style={{ margin: 0 }}>
                  <Link href="/login">Войдите в аккаунт</Link>, чтобы проголосовать.
                </p>
              ) : null}
            </div>
          ) : null}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "1rem",
            }}
          >
            <article className="godekan-card">
              <div
                className="godekan-meta"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "0.5rem",
                }}
              >
                <span>Инициатор: {duel.challenger?.name ?? "Участник"}</span>
                <span>Голосов: {votes.challenger}</span>
              </div>
              <div
                style={{
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.6,
                  marginBottom: "0.9rem",
                }}
              >
                {duel.challengerText || "Текст не представлен."}
              </div>
              {canVote ? (
                <button
                  type="button"
                  disabled={votePending}
                  onClick={() => handleVote("challenger")}
                  className="godekan-pill"
                  style={{
                    cursor: votePending ? "wait" : "pointer",
                    backgroundColor: "var(--accent-indigo)",
                    color: "var(--bg-card)",
                    border: "none",
                  }}
                >
                  Голосовать за инициатора
                </button>
              ) : null}
            </article>

            <article className="godekan-card">
              <div
                className="godekan-meta"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "0.5rem",
                }}
              >
                <span>Соперник: {duel.opponent?.name ?? "Участник"}</span>
                <span>Голосов: {votes.opponent}</span>
              </div>
              <div
                style={{
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.6,
                  marginBottom: "0.9rem",
                }}
              >
                {duel.opponentText || "Текст не представлен."}
              </div>
              {canVote ? (
                <button
                  type="button"
                  disabled={votePending}
                  onClick={() => handleVote("opponent")}
                  className="godekan-pill"
                  style={{
                    cursor: votePending ? "wait" : "pointer",
                    backgroundColor: "var(--accent-indigo)",
                    color: "var(--bg-card)",
                    border: "none",
                  }}
                >
                  Голосовать за соперника
                </button>
              ) : null}
            </article>
          </div>
        </section>
      ) : null}
    </main>
  );
}
