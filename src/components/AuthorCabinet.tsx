"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { WORK_GENRES, type WorkGenre, type WorkStatus } from "@/collections/Works";
import type {
  CabinetPostItem,
  CabinetUser,
  CabinetWorkItem,
  OriginalWorkOption,
} from "@/lib/cabinet/queries";
import { LANGUAGE_LABELS, LANGUAGES, type LanguageSlug } from "@/lib/languages";

const STATUS_LABELS: Record<WorkStatus, string> = {
  draft: "Черновик",
  pending: "На проверке",
  published: "Опубликовано",
};

export function AuthorCabinet({
  user,
  initialWorks,
  initialPosts = [],
  initialPendingWorks = [],
  originalOptions = [],
}: {
  user: CabinetUser;
  initialWorks: CabinetWorkItem[];
  initialPosts?: CabinetPostItem[];
  initialPendingWorks?: CabinetWorkItem[];
  originalOptions?: OriginalWorkOption[];
}) {
  const router = useRouter();
  const [works, setWorks] = useState<CabinetWorkItem[]>(initialWorks);
  const [posts, setPosts] = useState<CabinetPostItem[]>(initialPosts);
  const [pendingWorks, setPendingWorks] = useState<CabinetWorkItem[]>(initialPendingWorks);
  const [tab, setTab] = useState<"works" | "new" | "blogs" | "moderation" | "profile">("works");

  // Blog post state
  const [blogTitle, setBlogTitle] = useState("");
  const [blogBody, setBlogBody] = useState("");
  const [blogStatus, setBlogStatus] = useState<"draft" | "published">("published");
  const [blogPending, setBlogPending] = useState(false);

  // New / Edit work state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [genre, setGenre] = useState<WorkGenre>("prose");
  const [language, setLanguage] = useState<LanguageSlug>("russian");
  const [status, setStatus] = useState<WorkStatus>("draft");
  const [originalWorkId, setOriginalWorkId] = useState("");
  const [coverImageId, setCoverImageId] = useState("");
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [sourceFileId, setSourceFileId] = useState("");
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [docImporting, setDocImporting] = useState(false);
  const [docImportMessage, setDocImportMessage] = useState<string | null>(null);
  const [workMessage, setWorkMessage] = useState<string | null>(null);
  const [workError, setWorkError] = useState<string | null>(null);
  const [workPending, setWorkPending] = useState(false);

  // Profile state
  const [name, setName] = useState(user.name);
  const [aulOrigin, setAulOrigin] = useState(user.aulOrigin);
  const [bio, setBio] = useState(user.bio);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profilePending, setProfilePending] = useState(false);

  function startEdit(w: CabinetWorkItem) {
    setEditingId(w.id);
    setTitle(w.title);
    setBody(w.body);
    setGenre(w.genre);
    setLanguage(w.language);
    setStatus(w.status);
    setOriginalWorkId(w.originalWorkId);
    setCoverImageId(w.coverImageId);
    setCoverUrl(w.coverUrl);
    setSourceFileId(w.sourceFileId);
    setSourceFileName(w.sourceFileName);
    setDocImportMessage(null);
    setWorkError(null);
    setWorkMessage(null);
    setTab("new");
  }

  function resetWorkForm() {
    setEditingId(null);
    setTitle("");
    setBody("");
    setGenre("prose");
    setLanguage("russian");
    setStatus("draft");
    setOriginalWorkId("");
    setCoverImageId("");
    setCoverUrl(null);
    setSourceFileId("");
    setSourceFileName(null);
    setDocImportMessage(null);
  }

  async function handleDocumentImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocImporting(true);
    setWorkError(null);
    setDocImportMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/cabinet/import-document", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setWorkError(data.error ?? "Не удалось импортировать файл.");
        return;
      }

      const uploadedId = String(data.media?.id ?? "");
      const uploadedName =
        typeof data.media?.filename === "string" ? data.media.filename : file.name;
      setSourceFileId(uploadedId);
      setSourceFileName(uploadedName);

      if (!title.trim() && typeof data.suggestedTitle === "string" && data.suggestedTitle) {
        setTitle(data.suggestedTitle);
      }

      const extracted = typeof data.extractedText === "string" ? data.extractedText : "";
      if (extracted) {
        setBody(extracted);
        const chaptersInfo =
          typeof data.chapterCount === "number" && data.chapterCount > 1
            ? `, глав распознано: ${data.chapterCount}`
            : "";
        setDocImportMessage(
          `Файл «${uploadedName}» загружен, текст извлечён (${extracted.length} симв.${chaptersInfo}).`,
        );
      } else {
        setDocImportMessage(
          `Файл «${uploadedName}» прикреплён для читалки (текстовый слой не найден, при необходимости заполните текст вручную).`,
        );
      }
    } catch {
      setWorkError("Ошибка соединения при импорте документа.");
    } finally {
      setDocImporting(false);
      e.target.value = "";
    }
  }

  async function handleCoverFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    setWorkError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (title.trim()) {
        formData.append("alt", title.trim());
      }
      const res = await fetch("/api/cabinet/cover", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setWorkError(data.error ?? "Не удалось загрузить обложку.");
        return;
      }
      setCoverImageId(String(data.media?.id ?? ""));
      setCoverUrl(typeof data.media?.url === "string" && data.media.url ? data.media.url : null);
    } catch {
      setWorkError("Ошибка соединения при загрузке обложки.");
    } finally {
      setCoverUploading(false);
      e.target.value = "";
    }
  }

  async function handleSaveWork(e: FormEvent) {
    e.preventDefault();
    setWorkPending(true);
    setWorkError(null);
    setWorkMessage(null);

    try {
      const url = editingId ? `/api/cabinet/works/${editingId}` : "/api/cabinet/works";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body,
          genre,
          language,
          status,
          originalWork: originalWorkId || null,
          coverImage: coverImageId ? Number(coverImageId) : null,
          sourceFile: sourceFileId ? Number(sourceFileId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWorkError(data.error ?? "Не удалось сохранить произведение.");
        return;
      }

      const saved = data.work as Record<string, unknown>;
      const mapped: CabinetWorkItem = {
        id: String(saved.id ?? editingId ?? ""),
        title: String(saved.title ?? title),
        slug: String(saved.slug ?? ""),
        body: String(saved.body ?? body),
        genre: (saved.genre as WorkGenre) ?? genre,
        language: (saved.language as LanguageSlug) ?? language,
        status: (saved.status as WorkStatus) ?? status,
        originalWorkId,
        coverImageId,
        coverUrl,
        sourceFileId,
        sourceFileUrl: sourceFileId ? `/api/book-files/${sourceFileId}` : null,
        sourceFileName,
      };

      setWorks((prev) =>
        editingId
          ? prev.map((item) => (item.id === editingId ? mapped : item))
          : [mapped, ...prev],
      );
      setWorkMessage(editingId ? "Произведение обновлено." : "Произведение сохранено.");
      resetWorkForm();
      setTab("works");
      router.refresh();
    } catch {
      setWorkError("Ошибка соединения с сервером.");
    } finally {
      setWorkPending(false);
    }
  }

  async function handleDeleteWork(id: string) {
    try {
      const res = await fetch(`/api/cabinet/works/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setWorkError(data.error ?? "Не удалось удалить произведение.");
        return;
      }
      setWorks((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    } catch {
      setWorkError("Ошибка соединения с сервером.");
    }
  }

  async function handleSaveBlog(e: FormEvent) {
    e.preventDefault();
    setBlogPending(true);
    setWorkError(null);
    setWorkMessage(null);
    try {
      const res = await fetch("/api/cabinet/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: blogTitle, body: blogBody, status: blogStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWorkError(data.error ?? "Не удалось сохранить запись в блоге.");
        return;
      }
      const saved = data.post as Record<string, unknown>;
      setPosts((prev) => [
        {
          id: String(saved.id ?? ""),
          title: String(saved.title ?? blogTitle),
          slug: String(saved.slug ?? ""),
          body: String(saved.body ?? blogBody),
          status: saved.status === "published" ? "published" : "draft",
        },
        ...prev,
      ]);
      setBlogTitle("");
      setBlogBody("");
      setWorkMessage("Запись в блоге сохранена.");
      router.refresh();
    } catch {
      setWorkError("Ошибка соединения с сервером.");
    } finally {
      setBlogPending(false);
    }
  }

  async function handleDeleteBlog(id: string) {
    try {
      const res = await fetch(`/api/cabinet/posts/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setWorkError(data.error ?? "Не удалось удалить запись.");
        return;
      }
      setPosts((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    } catch {
      setWorkError("Ошибка соединения с сервером.");
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfilePending(true);
    setProfileError(null);
    setProfileMessage(null);

    try {
      const res = await fetch("/api/cabinet/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, aulOrigin, bio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error ?? "Не удалось обновить профиль.");
        return;
      }
      setProfileMessage("Профиль успешно обновлен.");
      router.refresh();
    } catch {
      setProfileError("Ошибка соединения с сервером.");
    } finally {
      setProfilePending(false);
    }
  }

  async function handleBecomeAuthor() {
    setProfilePending(true);
    setWorkError(null);
    try {
      const res = await fetch("/api/cabinet/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ becomeAuthor: true }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setWorkError(data.error ?? "Не удалось сменить статус на автора.");
        return;
      }
      window.location.reload();
    } catch {
      setWorkError("Ошибка соединения с сервером.");
    } finally {
      setProfilePending(false);
    }
  }

  async function handleModerate(workId: string, nextStatus: "published" | "draft") {
    setWorkError(null);
    setWorkMessage(null);
    try {
      const res = await fetch(`/api/cabinet/works/${workId}/moderate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWorkError(data.error ?? "Не удалось изменить статус.");
        return;
      }
      setPendingWorks((prev) => prev.filter((item) => item.id !== workId));
      setWorks((prev) =>
        prev.map((item) => (item.id === workId ? { ...item, status: nextStatus } : item)),
      );
      setWorkMessage(
        nextStatus === "published"
          ? "Произведение одобрено и опубликовано."
          : "Произведение возвращено в черновики.",
      );
      router.refresh();
    } catch {
      setWorkError("Ошибка соединения с сервером.");
    }
  }

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => setTab("works")}
          className={tab === "works" ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
        >
          Мои произведения ({works.length})
        </button>
        {user.canPublish && (
          <button
            type="button"
            onClick={() => {
              resetWorkForm();
              setTab("new");
            }}
            className={tab === "new" ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
          >
            {editingId ? "Редактирование" : "Новое произведение"}
          </button>
        )}
        {user.canPublish && (
          <button
            type="button"
            onClick={() => setTab("blogs")}
            className={tab === "blogs" ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
          >
            Мои блоги ({posts.length})
          </button>
        )}
        {user.canModerate && (
          <button
            type="button"
            onClick={() => setTab("moderation")}
            className={tab === "moderation" ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
          >
            На проверке ({pendingWorks.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab("profile")}
          className={tab === "profile" ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
        >
          Мой профиль
        </button>
      </div>

      {workMessage && (
        <div className="godekan-card" style={{ borderColor: "var(--accent-slate)" }}>
          <p style={{ margin: 0 }}>{workMessage}</p>
        </div>
      )}
      {workError && (
        <div className="godekan-card" style={{ borderColor: "var(--accent-terracotta)" }}>
          <p style={{ margin: 0 }}>{workError}</p>
        </div>
      )}

      {tab === "works" && (
        <section className="godekan-card">
          <h2 style={{ marginBottom: "0.75rem" }}>Мои произведения и черновики</h2>
          {!user.canPublish && (
            <div
              style={{
                marginBottom: "1rem",
                padding: "0.9rem 1rem",
                borderRadius: "8px",
                backgroundColor: "var(--bg-stone)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <p className="godekan-muted" style={{ margin: 0 }}>
                Сейчас у вас роль читателя. Переключите статус на автора, чтобы писать и отправлять произведения на проверку.
              </p>
              <button
                type="button"
                onClick={handleBecomeAuthor}
                disabled={profilePending}
                className="godekan-btn godekan-btn-primary"
              >
                {profilePending ? "Обновление..." : "Стать автором"}
              </button>
            </div>
          )}
          {works.length === 0 ? (
            <p className="godekan-muted">У вас пока нет произведений.</p>
          ) : (
            <div style={{ display: "grid", gap: "1rem" }}>
              {works.map((w) => (
                <article
                  key={w.id}
                  style={{
                    borderBottom: "1px solid var(--border-stone)",
                    paddingBottom: "0.75rem",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "1rem",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <p className="godekan-kicker" style={{ marginBottom: "0.2rem" }}>
                      {STATUS_LABELS[w.status]} · {LANGUAGE_LABELS[w.language]} ·{" "}
                      {WORK_GENRES.find((g) => g.slug === w.genre)?.label ?? w.genre}
                    </p>
                    <h3 style={{ margin: 0 }}>
                      {w.status === "published" && w.slug ? (
                        <Link href={`/works/${w.slug}`} className="godekan-link">
                          {w.title}
                        </Link>
                      ) : (
                        w.title
                      )}
                    </h3>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                    <button
                      type="button"
                      onClick={() => startEdit(w)}
                      className="godekan-btn"
                    >
                      Редактировать
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteWork(w.id)}
                      className="godekan-btn"
                    >
                      Удалить
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "new" && user.canPublish && (
        <section className="godekan-card">
          <h2 style={{ marginBottom: "1rem" }}>
            {editingId ? "Редактировать произведение" : "Опубликовать произведение"}
          </h2>
          <form onSubmit={handleSaveWork} style={{ display: "grid", gap: "1rem" }}>
            <div
              style={{
                padding: "0.85rem",
                borderRadius: "8px",
                border: "1px dashed var(--border-stone)",
                background: "var(--bg-elevated)",
                display: "grid",
                gap: "0.45rem",
              }}
            >
              <strong style={{ fontSize: "0.95rem" }}>
                Импорт из Word (.docx) или PDF (до 25 МБ)
              </strong>
              <span className="godekan-muted" style={{ fontSize: "0.86rem" }}>
                Загрузите готовый файл книги: текст и главы подставятся в редактор, а сам файл откроется во встроенной читалке PDF/Word.
              </span>
              <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="file"
                  accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  disabled={docImporting}
                  onChange={handleDocumentImport}
                />
                {docImporting && (
                  <span className="godekan-muted" style={{ fontSize: "0.86rem" }}>
                    Обработка документа…
                  </span>
                )}
                {sourceFileId && (
                  <button
                    type="button"
                    onClick={() => {
                      setSourceFileId("");
                      setSourceFileName(null);
                      setDocImportMessage(null);
                    }}
                    className="godekan-btn"
                    style={{ minHeight: "32px", padding: "0.25rem 0.65rem", fontSize: "0.84rem" }}
                  >
                    Убрать прикреплённый файл{sourceFileName ? ` (${sourceFileName})` : ""}
                  </button>
                )}
              </div>
              {docImportMessage && (
                <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--accent-indigo)" }}>
                  {docImportMessage}
                </p>
              )}
            </div>

            <label style={{ display: "grid", gap: "0.35rem" }}>
              <span>Название</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Например: Песня о старом ауле"
                style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
              />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem" }}>
              <label style={{ display: "grid", gap: "0.35rem" }}>
                <span>Язык</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageSlug)}
                  style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.slug} value={l.slug}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: "grid", gap: "0.35rem" }}>
                <span>Жанр</span>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value as WorkGenre)}
                  style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
                >
                  {WORK_GENRES.map((g) => (
                    <option key={g.slug} value={g.slug}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: "grid", gap: "0.35rem" }}>
                <span>Статус</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as WorkStatus)}
                  style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
                >
                  <option value="draft">Черновик (виден только вам)</option>
                  <option value="pending">Отправить на проверку админу</option>
                  {(user.role === "moderator" || user.role === "admin") && (
                    <option value="published">Опубликовать сразу</option>
                  )}
                </select>
              </label>
              {originalOptions.length > 0 && (
                <label style={{ display: "grid", gap: "0.35rem" }}>
                  <span>Оригинал (если это перевод, необязательно)</span>
                  <select
                    value={originalWorkId}
                    onChange={(e) => setOriginalWorkId(e.target.value)}
                    style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
                  >
                    <option value="">Без привязки к оригиналу</option>
                    {originalOptions
                      .filter((opt) => opt.id !== editingId)
                      .map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.title}
                        </option>
                      ))}
                  </select>
                </label>
              )}
            </div>

            <div style={{ display: "grid", gap: "0.45rem" }}>
              <span>Обложка книги (необязательно, JPG/PNG/WebP до 5 МБ)</span>
              <div style={{ display: "flex", gap: "0.9rem", alignItems: "center", flexWrap: "wrap" }}>
                {coverUrl && (
                  <img
                    src={coverUrl}
                    alt={title || "Обложка книги"}
                    style={{
                      width: "72px",
                      height: "108px",
                      objectFit: "cover",
                      borderRadius: "6px",
                      border: "1px solid var(--border-stone)",
                    }}
                  />
                )}
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    disabled={coverUploading}
                    onChange={handleCoverFileChange}
                  />
                  {coverUploading && (
                    <span className="godekan-muted" style={{ fontSize: "0.88rem" }}>
                      Загрузка обложки...
                    </span>
                  )}
                  {coverUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoverImageId("");
                        setCoverUrl(null);
                      }}
                      className="godekan-btn"
                      style={{ minHeight: "34px", padding: "0.3rem 0.7rem", fontSize: "0.85rem" }}
                    >
                      Убрать обложку
                    </button>
                  )}
                </div>
              </div>
            </div>

            <label style={{ display: "grid", gap: "0.35rem" }}>
              <span>
                Текст {genre === "short" ? `(символов: ${body.trim().length} / 1200)` : ""}
              </span>
              <textarea
                required
                rows={10}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Напишите текст произведения..."
                style={{ padding: "0.65rem", borderRadius: "6px", border: "1px solid var(--border-stone)", fontFamily: "var(--font-serif)" }}
              />
              <span className="godekan-muted" style={{ fontSize: "0.85rem" }}>
                Подсказка для глав: начинайте каждую главу с новой строки словами «Глава 1», «Часть 1», «Пролог», «# Название» или римскими цифрами («I», «II», «III») – читалка сама построит оглавление.{" "}
                <Link href="/poster" className="godekan-link">
                  Полные правила публикации →
                </Link>
              </span>
            </label>

            <div style={{ display: "flex", gap: "0.6rem" }}>
              <button type="submit" disabled={workPending} className="godekan-btn godekan-btn-primary">
                {workPending ? "Сохранение..." : editingId ? "Сохранить изменения" : "Сохранить"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    resetWorkForm();
                    setTab("works");
                  }}
                  className="godekan-btn"
                >
                  Отмена
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {tab === "blogs" && user.canPublish && (
        <section className="godekan-card" style={{ display: "grid", gap: "1.25rem" }}>
          <div>
            <h2 style={{ marginBottom: "0.75rem" }}>Новая запись в блог</h2>
            <form onSubmit={handleSaveBlog} style={{ display: "grid", gap: "0.85rem" }}>
              <input
                type="text"
                required
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                placeholder="Заголовок заметки"
                style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
              />
              <textarea
                required
                rows={5}
                value={blogBody}
                onChange={(e) => setBlogBody(e.target.value)}
                placeholder="Мысли о литературе, заметки о работе над текстами..."
                style={{ padding: "0.6rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
              />
              <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
                <select
                  value={blogStatus}
                  onChange={(e) => setBlogStatus(e.target.value === "draft" ? "draft" : "published")}
                  style={{ padding: "0.5rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
                >
                  <option value="published">Опубликовать сразу</option>
                  <option value="draft">Черновик</option>
                </select>
                <button type="submit" disabled={blogPending} className="godekan-btn godekan-btn-primary">
                  {blogPending ? "Сохранение..." : "Сохранить запись"}
                </button>
              </div>
            </form>
          </div>

          <div>
            <h3 style={{ marginBottom: "0.6rem" }}>Мои записи</h3>
            {posts.length === 0 ? (
              <p className="godekan-muted">Записей в блоге пока нет.</p>
            ) : (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                {posts.map((p) => (
                  <article
                    key={p.id}
                    style={{
                      borderBottom: "1px solid var(--border-stone)",
                      paddingBottom: "0.6rem",
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "1rem",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <span className="godekan-kicker">
                        {p.status === "published" ? "Опубликовано" : "Черновик"}
                      </span>
                      <h4 style={{ margin: "0.15rem 0 0" }}>
                        {p.status === "published" && p.slug ? (
                          <Link href={`/posts#${p.slug}`} className="godekan-link">
                            {p.title}
                          </Link>
                        ) : (
                          p.title
                        )}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlog(p.id)}
                      className="godekan-btn"
                    >
                      Удалить
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "moderation" && user.canModerate && (
        <section className="godekan-card">
          <div
            style={{
              marginBottom: "1.25rem",
              paddingBottom: "1rem",
              borderBottom: "1px solid var(--border-stone)",
            }}
          >
            <h2 style={{ marginBottom: "0.5rem" }}>Инструменты редакции</h2>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <a
                href="/admin/collections/journal-issues/create"
                className="godekan-btn"
              >
                Создать выпуск журнала
              </a>
              <a
                href="/admin/collections/contests/create"
                className="godekan-btn"
              >
                Создать конкурс
              </a>
              <a
                href="/admin/collections/nominations/create"
                className="godekan-btn"
              >
                Добавить номинацию
              </a>
              <a
                href="/admin/collections/posts/create"
                className="godekan-btn"
              >
                Опубликовать новость
              </a>
            </div>
          </div>

          <h2 style={{ marginBottom: "0.75rem" }}>Произведения на проверке</h2>
          {pendingWorks.length === 0 ? (
            <p className="godekan-muted">Очередь проверки пуста.</p>
          ) : (
            <div style={{ display: "grid", gap: "1rem" }}>
              {pendingWorks.map((w) => (
                <article
                  key={w.id}
                  style={{
                    borderBottom: "1px solid var(--border-stone)",
                    paddingBottom: "0.9rem",
                    display: "grid",
                    gap: "0.5rem",
                  }}
                >
                  <div>
                    <p className="godekan-kicker" style={{ marginBottom: "0.2rem" }}>
                      {LANGUAGE_LABELS[w.language]} ·{" "}
                      {WORK_GENRES.find((g) => g.slug === w.genre)?.label ?? w.genre}
                      {w.authorName ? ` · ${w.authorName}` : ""}
                    </p>
                    <h3 style={{ margin: 0 }}>{w.title}</h3>
                  </div>
                  <p className="godekan-muted" style={{ margin: 0, whiteSpace: "pre-line" }}>
                    {w.body.length > 260 ? `${w.body.slice(0, 260).trimEnd()}...` : w.body}
                  </p>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => handleModerate(w.id, "published")}
                      className="godekan-btn godekan-btn-primary"
                    >
                      Опубликовать
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerate(w.id, "draft")}
                      className="godekan-btn"
                    >
                      Вернуть в черновики
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "profile" && (
        <section className="godekan-card">
          <h2 style={{ marginBottom: "1rem" }}>Редактирование профиля</h2>
          {profileMessage && <p style={{ color: "var(--accent-slate)" }}>{profileMessage}</p>}
          {profileError && <p style={{ color: "var(--accent-terracotta)" }}>{profileError}</p>}
          <form onSubmit={handleSaveProfile} style={{ display: "grid", gap: "1rem" }}>
            <label style={{ display: "grid", gap: "0.35rem" }}>
              <span>Имя или псевдоним</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
              />
            </label>
            <label style={{ display: "grid", gap: "0.35rem" }}>
              <span>Родовой аул или город</span>
              <input
                type="text"
                value={aulOrigin}
                onChange={(e) => setAulOrigin(e.target.value)}
                placeholder="Например: Хунзах, Кубачи, Ахты..."
                style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
              />
            </label>
            <label style={{ display: "grid", gap: "0.35rem" }}>
              <span>О себе</span>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                style={{ padding: "0.55rem", borderRadius: "6px", border: "1px solid var(--border-stone)" }}
              />
            </label>
            <div>
              <button type="submit" disabled={profilePending} className="godekan-btn godekan-btn-primary">
                {profilePending ? "Сохранение..." : "Сохранить профиль"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
