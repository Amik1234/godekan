"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  MOUNTAIN_REACTIONS,
  type MountainReactionKey,
} from "@/lib/reactions";

export interface WorkCommentItem {
  id: string | number;
  body: string;
  parentId: string | number | null;
  isHidden: boolean;
  createdAt: string;
  author: {
    id: string | number | null;
    name: string;
    slug: string | null;
  };
}

interface WorkInteractionsProps {
  workId: string | number;
  initialCounts: Record<MountainReactionKey, number>;
  initialUserReactions: MountainReactionKey[];
  initialComments: WorkCommentItem[];
  isAuthenticated: boolean;
  canHideComments: boolean;
  canDeleteComments: boolean;
}

export function WorkInteractions({
  workId,
  initialCounts,
  initialUserReactions,
  initialComments,
  isAuthenticated,
  canHideComments,
  canDeleteComments,
}: WorkInteractionsProps) {
  const [counts, setCounts] =
    useState<Record<MountainReactionKey, number>>(initialCounts);
  const [userReactions, setUserReactions] =
    useState<MountainReactionKey[]>(initialUserReactions);
  const [reactionPending, setReactionPending] =
    useState<MountainReactionKey | null>(null);
  const [reactionError, setReactionError] = useState<string | null>(null);

  const [comments, setComments] = useState<WorkCommentItem[]>(initialComments);
  const [newCommentBody, setNewCommentBody] = useState("");
  const [replyToId, setReplyToId] = useState<string | number | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  async function handleToggleReaction(reactionKey: MountainReactionKey) {
    if (!isAuthenticated) {
      setReactionError("Войдите, чтобы оставить реакцию.");
      return;
    }

    setReactionError(null);
    setReactionPending(reactionKey);
    try {
      const response = await fetch(`/api/works/${workId}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reactionKey }),
      });

      const data = (await response.json()) as {
        error?: string;
        counts?: Record<MountainReactionKey, number>;
        userReactions?: MountainReactionKey[];
      };

      if (!response.ok) {
        setReactionError(data.error ?? "Не удалось сохранить реакцию.");
        return;
      }

      if (data.counts) setCounts(data.counts);
      if (data.userReactions) setUserReactions(data.userReactions);
    } catch {
      setReactionError("Ошибка соединения при отправке реакции.");
    } finally {
      setReactionPending(null);
    }
  }

  async function submitComment(body: string, parentId: string | number | null) {
    if (!isAuthenticated) {
      setCommentError("Войдите, чтобы оставить комментарий.");
      return false;
    }

    const trimmed = body.trim();
    if (!trimmed) {
      setCommentError("Введите текст комментария.");
      return false;
    }

    setCommentError(null);
    setCommentSubmitting(true);
    try {
      const response = await fetch(`/api/works/${workId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: trimmed,
          parentId: parentId ?? undefined,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        comment?: WorkCommentItem;
      };

      if (!response.ok || !data.comment) {
        setCommentError(data.error ?? "Не удалось отправить комментарий.");
        return false;
      }

      setComments((prev) => [...prev, data.comment!]);
      return true;
    } catch {
      setCommentError("Ошибка соединения при отправке комментария.");
      return false;
    } finally {
      setCommentSubmitting(false);
    }
  }

  async function handleTopLevelSubmit(event: FormEvent) {
    event.preventDefault();
    const ok = await submitComment(newCommentBody, null);
    if (ok) {
      setNewCommentBody("");
    }
  }

  async function handleReplySubmit(
    event: FormEvent,
    parentId: string | number,
  ) {
    event.preventDefault();
    const ok = await submitComment(replyBody, parentId);
    if (ok) {
      setReplyBody("");
      setReplyToId(null);
    }
  }

  async function handleToggleHide(comment: WorkCommentItem) {
    setCommentError(null);
    try {
      const response = await fetch(`/api/works/${workId}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commentId: comment.id,
          isHidden: !comment.isHidden,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        comment?: WorkCommentItem;
      };
      if (!response.ok || !data.comment) {
        setCommentError(data.error ?? "Не удалось обновить комментарий.");
        return;
      }
      setComments((prev) =>
        prev.map((item) => (item.id === comment.id ? data.comment! : item)),
      );
    } catch {
      setCommentError("Ошибка соединения при модерации комментария.");
    }
  }

  async function handleDelete(commentId: string | number) {
    setCommentError(null);
    try {
      const response = await fetch(
        `/api/works/${workId}/comments?commentId=${encodeURIComponent(String(commentId))}`,
        { method: "DELETE" },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setCommentError(data.error ?? "Не удалось удалить комментарий.");
        return;
      }
      setComments((prev) =>
        prev.filter(
          (item) => item.id !== commentId && item.parentId !== commentId,
        ),
      );
    } catch {
      setCommentError("Ошибка соединения при удалении комментария.");
    }
  }

  const topLevelComments = comments.filter((c) => c.parentId === null);
  const repliesByParent = new Map<string, WorkCommentItem[]>();
  for (const comment of comments) {
    if (comment.parentId !== null) {
      const key = String(comment.parentId);
      const list = repliesByParent.get(key) ?? [];
      list.push(comment);
      repliesByParent.set(key, list);
    }
  }

  return (
    <section style={{ marginTop: "2.5rem" }}>
      <div
        style={{
          padding: "1.25rem",
          border: "1px solid #dfd6c9",
          borderRadius: "8px",
          backgroundColor: "#fffdf9",
          marginBottom: "2rem",
        }}
      >
        <h2 style={{ fontSize: "1.15rem", margin: "0 0 0.75rem" }}>
          Горские реакции
        </h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {MOUNTAIN_REACTIONS.map((reaction) => {
            const isActive = userReactions.includes(reaction.key);
            const count = counts[reaction.key] ?? 0;
            const isPending = reactionPending === reaction.key;

            return (
              <button
                key={reaction.key}
                type="button"
                disabled={isPending}
                onClick={() => handleToggleReaction(reaction.key)}
                aria-pressed={isActive}
                style={{
                  padding: "0.45rem 0.85rem",
                  borderRadius: "6px",
                  border: "1px solid #dfd6c9",
                  backgroundColor: isActive ? "#2c221a" : "#faf7f2",
                  color: isActive ? "#fffdf9" : "#2c221a",
                  cursor: isPending ? "wait" : "pointer",
                  fontSize: "0.92rem",
                  fontFamily: "inherit",
                }}
              >
                {reaction.label} · {count}
              </button>
            );
          })}
        </div>
        {reactionError && (
          <p style={{ margin: "0.75rem 0 0", color: "#8b261d", fontSize: "0.9rem" }}>
            {reactionError}
          </p>
        )}
      </div>

      <div
        style={{
          padding: "1.25rem",
          border: "1px solid #dfd6c9",
          borderRadius: "8px",
          backgroundColor: "#fffdf9",
        }}
      >
        <h2 style={{ fontSize: "1.25rem", margin: "0 0 1rem" }}>
          Обсуждение на годекане ({comments.length})
        </h2>

        {isAuthenticated ? (
          <form onSubmit={handleTopLevelSubmit} style={{ marginBottom: "1.5rem" }}>
            <label
              htmlFor="new-comment-body"
              style={{ display: "block", marginBottom: "0.4rem", fontSize: "0.9rem" }}
            >
              Ваш отклик на произведение
            </label>
            <textarea
              id="new-comment-body"
              rows={3}
              value={newCommentBody}
              onChange={(e) => setNewCommentBody(e.target.value)}
              placeholder="Поделитесь мыслями..."
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "0.65rem",
                borderRadius: "6px",
                border: "1px solid #dfd6c9",
                backgroundColor: "#faf7f2",
                fontFamily: "inherit",
                fontSize: "0.95rem",
                marginBottom: "0.6rem",
              }}
            />
            <button
              type="submit"
              disabled={commentSubmitting}
              style={{
                padding: "0.45rem 1rem",
                borderRadius: "6px",
                border: "1px solid #2c221a",
                backgroundColor: "#2c221a",
                color: "#fffdf9",
                cursor: commentSubmitting ? "wait" : "pointer",
                fontFamily: "inherit",
                fontSize: "0.92rem",
              }}
            >
              {commentSubmitting ? "Отправка..." : "Отправить комментарий"}
            </button>
          </form>
        ) : (
          <p style={{ margin: "0 0 1.25rem", color: "#5c5146", fontSize: "0.95rem" }}>
            Войдите в аккаунт, чтобы оставлять реакции и комментарии.
          </p>
        )}

        {commentError && (
          <p style={{ margin: "0 0 1rem", color: "#8b261d", fontSize: "0.9rem" }}>
            {commentError}
          </p>
        )}

        {topLevelComments.length === 0 ? (
          <p style={{ margin: 0, color: "#6b5d50" }}>
            Пока нет комментариев. Будьте первым, кто откликнется.
          </p>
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
            {topLevelComments.map((comment) => {
              const replies = repliesByParent.get(String(comment.id)) ?? [];

              return (
                <li
                  key={comment.id}
                  style={{
                    padding: "1rem",
                    border: "1px solid #ece4d8",
                    borderRadius: "6px",
                    backgroundColor: comment.isHidden ? "#f3ede3" : "#faf7f2",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.5rem",
                      marginBottom: "0.4rem",
                      fontSize: "0.88rem",
                      color: "#5c5146",
                    }}
                  >
                    <div>
                      {comment.author.slug ? (
                        <Link
                          href={`/people/${comment.author.slug}`}
                          style={{ color: "#2c221a", fontWeight: 700, textDecoration: "none" }}
                        >
                          {comment.author.name}
                        </Link>
                      ) : (
                        <strong style={{ color: "#2c221a" }}>
                          {comment.author.name}
                        </strong>
                      )}
                      {comment.isHidden && (
                        <span style={{ marginLeft: "0.5rem", color: "#8b261d" }}>
                          (скрыт модератором)
                        </span>
                      )}
                    </div>
                  </div>

                  <p style={{ margin: "0 0 0.6rem", whiteSpace: "pre-wrap" }}>
                    {comment.body}
                  </p>

                  <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.85rem" }}>
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyToId(
                            replyToId === comment.id ? null : comment.id,
                          );
                          setReplyBody("");
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          color: "#5c5146",
                          cursor: "pointer",
                          textDecoration: "underline",
                          fontFamily: "inherit",
                        }}
                      >
                        {replyToId === comment.id ? "Отменить ответ" : "Ответить"}
                      </button>
                    )}

                    {canHideComments && (
                      <button
                        type="button"
                        onClick={() => handleToggleHide(comment)}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          color: "#5c5146",
                          cursor: "pointer",
                          textDecoration: "underline",
                          fontFamily: "inherit",
                        }}
                      >
                        {comment.isHidden ? "Показать" : "Скрыть"}
                      </button>
                    )}

                    {canDeleteComments && (
                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          color: "#8b261d",
                          cursor: "pointer",
                          textDecoration: "underline",
                          fontFamily: "inherit",
                        }}
                      >
                        Удалить
                      </button>
                    )}
                  </div>

                  {replyToId === comment.id && (
                    <form
                      onSubmit={(e) => handleReplySubmit(e, comment.id)}
                      style={{ marginTop: "0.75rem" }}
                    >
                      <textarea
                        rows={2}
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Ваш ответ..."
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "0.5rem",
                          borderRadius: "6px",
                          border: "1px solid #dfd6c9",
                          backgroundColor: "#fffdf9",
                          fontFamily: "inherit",
                          fontSize: "0.9rem",
                          marginBottom: "0.45rem",
                        }}
                      />
                      <button
                        type="submit"
                        disabled={commentSubmitting}
                        style={{
                          padding: "0.35rem 0.85rem",
                          borderRadius: "6px",
                          border: "1px solid #2c221a",
                          backgroundColor: "#2c221a",
                          color: "#fffdf9",
                          cursor: commentSubmitting ? "wait" : "pointer",
                          fontFamily: "inherit",
                          fontSize: "0.85rem",
                        }}
                      >
                        Отправить ответ
                      </button>
                    </form>
                  )}

                  {replies.length > 0 && (
                    <ul
                      style={{
                        listStyle: "none",
                        padding: "0.75rem 0 0 1.25rem",
                        margin: "0.75rem 0 0",
                        borderLeft: "2px solid #dfd6c9",
                        display: "grid",
                        gap: "0.65rem",
                      }}
                    >
                      {replies.map((reply) => (
                        <li
                          key={reply.id}
                          style={{
                            padding: "0.65rem 0.85rem",
                            borderRadius: "6px",
                            backgroundColor: reply.isHidden
                              ? "#f3ede3"
                              : "#fffdf9",
                            border: "1px solid #ece4d8",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "0.85rem",
                              color: "#5c5146",
                              marginBottom: "0.25rem",
                            }}
                          >
                            {reply.author.slug ? (
                              <Link
                                href={`/people/${reply.author.slug}`}
                                style={{
                                  color: "#2c221a",
                                  fontWeight: 700,
                                  textDecoration: "none",
                                }}
                              >
                                {reply.author.name}
                              </Link>
                            ) : (
                              <strong style={{ color: "#2c221a" }}>
                                {reply.author.name}
                              </strong>
                            )}
                            {reply.isHidden && (
                              <span style={{ marginLeft: "0.5rem", color: "#8b261d" }}>
                                (скрыт модератором)
                              </span>
                            )}
                          </div>
                          <p style={{ margin: "0 0 0.4rem", whiteSpace: "pre-wrap" }}>
                            {reply.body}
                          </p>
                          {(canHideComments || canDeleteComments) && (
                            <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.8rem" }}>
                              {canHideComments && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleHide(reply)}
                                  style={{
                                    background: "none",
                                    border: "none",
                                    padding: 0,
                                    color: "#5c5146",
                                    cursor: "pointer",
                                    textDecoration: "underline",
                                    fontFamily: "inherit",
                                  }}
                                >
                                  {reply.isHidden ? "Показать" : "Скрыть"}
                                </button>
                              )}
                              {canDeleteComments && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(reply.id)}
                                  style={{
                                    background: "none",
                                    border: "none",
                                    padding: 0,
                                    color: "#8b261d",
                                    cursor: "pointer",
                                    textDecoration: "underline",
                                    fontFamily: "inherit",
                                  }}
                                >
                                  Удалить
                                </button>
                              )}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
