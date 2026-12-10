"use client";

import { useEffect, useMemo, useState } from "react";
import {
  READER_FONT_SIZE_DEFAULT,
  READER_FONT_SIZE_MAX,
  READER_FONT_SIZE_MIN,
  READER_FONT_STORAGE_KEY,
  READER_LINE_HEIGHT_STORAGE_KEY,
  READER_THEME_STORAGE_KEY,
  clampReaderFontSize,
  parseWorkChapters,
  type ReaderLineHeight,
  type ReaderTheme,
} from "@/lib/readerPrefs";

import { DocumentViewer } from "@/components/DocumentViewer";
import type { WorkSourceFileRef } from "@/lib/works";

interface WorkReaderProps {
  body: string;
  originalWork?: { title: string; body: string } | null;
  sourceFile?: WorkSourceFileRef | null;
}

const THEME_STYLES: Record<
  ReaderTheme,
  { label: string; backgroundColor: string; color: string; borderColor: string }
> = {
  paper: {
    label: "Тёплая бумага",
    backgroundColor: "transparent",
    color: "var(--ink-primary)",
    borderColor: "var(--border-stone)",
  },
  white: {
    label: "Белая страница",
    backgroundColor: "#ffffff",
    color: "#1b1b1b",
    borderColor: "#dcdcdc",
  },
  night: {
    label: "Ночной годекан",
    backgroundColor: "#1d1a16",
    color: "#ece5d8",
    borderColor: "#3a332b",
  },
};

export function WorkReader({
  body,
  originalWork = null,
  sourceFile = null,
}: WorkReaderProps) {
  const chapters = useMemo(() => parseWorkChapters(body), [body]);
  const hasMultipleChapters = chapters.length > 1;

  const [readerMode, setReaderMode] = useState<"text" | "document">("text");

  const [fontSize, setFontSize] = useState<number>(READER_FONT_SIZE_DEFAULT);
  const [lineHeight, setLineHeight] = useState<ReaderLineHeight>(1.8);
  const [theme, setTheme] = useState<ReaderTheme>("paper");
  const [menuOpen, setMenuOpen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number | "all">(
    hasMultipleChapters ? 0 : "all",
  );

  useEffect(() => {
    try {
      const savedSize = window.localStorage.getItem(READER_FONT_STORAGE_KEY);
      if (savedSize !== null) {
        const parsed = Number(savedSize);
        if (Number.isFinite(parsed)) {
          setFontSize(clampReaderFontSize(parsed));
        }
      }
      const savedTheme = window.localStorage.getItem(READER_THEME_STORAGE_KEY);
      if (savedTheme === "paper" || savedTheme === "white" || savedTheme === "night") {
        setTheme(savedTheme);
      }
      const savedLh = Number(window.localStorage.getItem(READER_LINE_HEIGHT_STORAGE_KEY));
      if (savedLh === 1.5 || savedLh === 1.8 || savedLh === 2.1) {
        setLineHeight(savedLh);
      }
    } catch {
      // Ignore storage access errors in restricted environments.
    }
  }, []);

  function updateFontSize(nextSize: number) {
    const clamped = clampReaderFontSize(nextSize);
    setFontSize(clamped);
    try {
      window.localStorage.setItem(READER_FONT_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage access errors.
    }
  }

  function updateTheme(nextTheme: ReaderTheme) {
    setTheme(nextTheme);
    try {
      window.localStorage.setItem(READER_THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage access errors.
    }
  }

  function updateLineHeight(nextLh: ReaderLineHeight) {
    setLineHeight(nextLh);
    try {
      window.localStorage.setItem(READER_LINE_HEIGHT_STORAGE_KEY, String(nextLh));
    } catch {
      // Ignore storage access errors.
    }
  }

  function selectChapter(idx: number | "all") {
    setActiveChapterIdx(idx);
    setChaptersOpen(false);
  }

  const themeStyle = THEME_STYLES[theme];
  const visibleChapters =
    activeChapterIdx === "all"
      ? chapters
      : [chapters[activeChapterIdx] ?? chapters[0]];

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      {sourceFile && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            alignItems: "center",
            paddingBottom: "0.5rem",
            borderBottom: "1px solid var(--border-stone)",
          }}
        >
          <button
            type="button"
            className={readerMode === "text" ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
            onClick={() => setReaderMode("text")}
          >
            📖 Текстовая читалка
          </button>
          <button
            type="button"
            className={readerMode === "document" ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
            onClick={() => setReaderMode("document")}
          >
            📄 Оригинал ({sourceFile.kind === "pdf" ? "PDF" : "Word"})
          </button>
        </div>
      )}

      {readerMode === "document" && sourceFile ? (
        <DocumentViewer file={sourceFile} />
      ) : (
        <>
      <div
        className="godekan-reader-toolbar"
        role="region"
        aria-label="Панель управления читалкой"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.75rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          {hasMultipleChapters && (
            <button
              type="button"
              className="godekan-btn"
              aria-expanded={chaptersOpen}
              onClick={() => setChaptersOpen((prev) => !prev)}
            >
              Главы ({chapters.length}) {chaptersOpen ? "▴" : "▾"}
            </button>
          )}
          {hasMultipleChapters && activeChapterIdx !== "all" && (
            <span className="godekan-meta">
              {chapters[activeChapterIdx]?.title}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          {originalWork?.body && (
            <button
              type="button"
              className={showOriginal ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
              onClick={() => setShowOriginal((prev) => !prev)}
            >
              {showOriginal ? "Скрыть оригинал" : "Оригинал рядом"}
            </button>
          )}
          <button
            type="button"
            className="godekan-btn"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            Настройки читалки {menuOpen ? "▴" : "▾"}
          </button>
        </div>
      </div>

      {hasMultipleChapters && chaptersOpen && (
        <nav
          aria-label="Навигация по главам"
          className="godekan-card"
          style={{
            padding: "1rem",
            backgroundColor: "var(--bg-stone)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.6rem",
              gap: "0.5rem",
              flexWrap: "wrap",
            }}
          >
            <strong style={{ fontSize: "0.95rem" }}>Оглавление</strong>
            <button
              type="button"
              className="godekan-btn"
              onClick={() => selectChapter("all")}
              style={{ fontSize: "0.85rem" }}
            >
              {activeChapterIdx === "all" ? "Показаны все главы ✓" : "Показать весь текст"}
            </button>
          </div>
          <ol
            style={{
              margin: 0,
              paddingLeft: "1.25rem",
              display: "grid",
              gap: "0.35rem",
            }}
          >
            {chapters.map((ch, idx) => {
              const isCurrent = activeChapterIdx === idx;
              return (
                <li key={ch.id}>
                  <button
                    type="button"
                    onClick={() => selectChapter(idx)}
                    style={{
                      background: "transparent",
                      border: "none",
                      padding: "0.15rem 0",
                      cursor: "pointer",
                      textAlign: "left",
                      color: isCurrent ? "var(--accent-terracotta)" : "var(--ink-primary)",
                      fontWeight: isCurrent ? 700 : 400,
                      textDecoration: isCurrent ? "underline" : "none",
                    }}
                  >
                    {ch.title}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {menuOpen && (
        <div
          className="godekan-card"
          role="region"
          aria-label="Раскрывающееся меню настроек читалки"
          style={{
            padding: "1rem",
            backgroundColor: "var(--bg-stone)",
            display: "grid",
            gap: "0.9rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <span className="godekan-meta">
              Размер шрифта: <strong>{fontSize} px</strong>
            </span>
            <div className="godekan-reader-controls">
              <button
                type="button"
                className="godekan-reader-btn"
                onClick={() => updateFontSize(fontSize - 1)}
                disabled={fontSize <= READER_FONT_SIZE_MIN}
                aria-label="Уменьшить размер шрифта"
              >
                A-
              </button>
              <button
                type="button"
                className="godekan-reader-btn"
                onClick={() => updateFontSize(READER_FONT_SIZE_DEFAULT)}
                disabled={fontSize === READER_FONT_SIZE_DEFAULT}
                aria-label="Сбросить размер шрифта"
              >
                {READER_FONT_SIZE_DEFAULT} px
              </button>
              <button
                type="button"
                className="godekan-reader-btn"
                onClick={() => updateFontSize(fontSize + 1)}
                disabled={fontSize >= READER_FONT_SIZE_MAX}
                aria-label="Увеличить размер шрифта"
              >
                A+
              </button>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <span className="godekan-meta">Межстрочный интервал:</span>
            <div style={{ display: "flex", gap: "0.4rem" }}>
              {([1.5, 1.8, 2.1] as const).map((lh) => (
                <button
                  key={lh}
                  type="button"
                  onClick={() => updateLineHeight(lh)}
                  className={lineHeight === lh ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
                >
                  {lh}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <span className="godekan-meta">Оформление страницы:</span>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {(Object.keys(THEME_STYLES) as ReaderTheme[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => updateTheme(key)}
                  className={theme === key ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
                >
                  {THEME_STYLES[key].label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <span className="godekan-meta">Экспорт:</span>
            <button
              type="button"
              onClick={() => window.print()}
              className="godekan-btn"
            >
              Печать / Сохранить в PDF
            </button>
          </div>
        </div>
      )}

      <div
        style={{
          display: showOriginal && originalWork?.body ? "grid" : "block",
          gridTemplateColumns:
            showOriginal && originalWork?.body
              ? "repeat(auto-fit, minmax(280px, 1fr))"
              : undefined,
          gap: "1.5rem",
        }}
      >
        <div
          style={{
            padding: theme === "paper" ? "0" : "1.25rem",
            borderRadius: theme === "paper" ? "0" : "8px",
            backgroundColor: themeStyle.backgroundColor,
            color: themeStyle.color,
            border: theme === "paper" ? "none" : `1px solid ${themeStyle.borderColor}`,
            fontFamily: "var(--font-serif)",
            fontSize: `${fontSize}px`,
            lineHeight,
            transition: "background-color 0.2s ease, color 0.2s ease",
          }}
        >
          {visibleChapters.map((ch) => (
            <section key={ch.id} id={ch.id} style={{ marginBottom: "1.75rem" }}>
              {hasMultipleChapters && (
                <h2 style={{ fontSize: "1.25em", margin: "0 0 0.75rem", color: "inherit" }}>
                  {ch.title}
                </h2>
              )}
              <div style={{ whiteSpace: "pre-wrap" }}>{ch.content}</div>
            </section>
          ))}
        </div>

        {showOriginal && originalWork?.body && (
          <aside
            aria-label="Текст оригинала"
            style={{
              padding: "1.25rem",
              borderRadius: "8px",
              backgroundColor: "var(--bg-stone)",
              border: "1px solid var(--border-stone)",
              fontFamily: "var(--font-serif)",
              fontSize: `${fontSize}px`,
              lineHeight,
              color: "var(--ink-primary)",
            }}
          >
            <p className="godekan-kicker" style={{ marginTop: 0, marginBottom: "0.5rem" }}>
              Оригинал: {originalWork.title}
            </p>
            <div style={{ whiteSpace: "pre-wrap" }}>{originalWork.body}</div>
          </aside>
        )}
      </div>

      {hasMultipleChapters && activeChapterIdx !== "all" && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
            paddingTop: "0.75rem",
            borderTop: "1px solid var(--border-stone)",
          }}
        >
          <button
            type="button"
            className="godekan-btn"
            disabled={activeChapterIdx <= 0}
            onClick={() => setActiveChapterIdx(Math.max(0, activeChapterIdx - 1))}
          >
            ← Предыдущая глава
          </button>
          <span className="godekan-meta">
            Глава {activeChapterIdx + 1} из {chapters.length}
          </span>
          <button
            type="button"
            className="godekan-btn godekan-btn-primary"
            disabled={activeChapterIdx >= chapters.length - 1}
            onClick={() =>
              setActiveChapterIdx(Math.min(chapters.length - 1, activeChapterIdx + 1))
            }
          >
            Следующая глава →
          </button>
        </div>
      )}
        </>
      )}
    </div>
  );
}
