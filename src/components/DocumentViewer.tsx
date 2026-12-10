"use client";

import { useEffect, useRef, useState } from "react";
import type { WorkSourceFileRef } from "@/lib/works";

interface DocumentViewerProps {
  file: WorkSourceFileRef;
}

export function DocumentViewer({ file }: DocumentViewerProps) {
  const isPdf = file.kind === "pdf";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nightMode, setNightMode] = useState(false);

  // PDF state
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [scale, setScale] = useState(1.15);
  const [spreadMode, setSpreadMode] = useState(false);

  // Word state
  const [docxZoom, setDocxZoom] = useState(100);

  const canvasLeftRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRightRef = useRef<HTMLCanvasElement | null>(null);
  const docxHostRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<unknown>(null);

  // Restore saved PDF page
  useEffect(() => {
    if (!isPdf) return;
    try {
      const saved = window.localStorage.getItem(`godekan_doc_page_${file.id}`);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isInteger(parsed) && parsed >= 1) {
          setPage(parsed);
          setPageInput(String(parsed));
        }
      }
    } catch {
      // Ignore storage errors.
    }
  }, [file.id, isPdf]);

  // Persist PDF page
  useEffect(() => {
    if (!isPdf || numPages === 0) return;
    setPageInput(String(page));
    try {
      window.localStorage.setItem(`godekan_doc_page_${file.id}`, String(page));
    } catch {
      // Ignore storage errors.
    }
  }, [file.id, isPdf, numPages, page]);

  // Load PDF or DOCX
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function loadDocument() {
      try {
        if (isPdf) {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
          const task = pdfjs.getDocument({ url: file.url });
          const doc = await task.promise;
          if (cancelled) return;
          pdfDocRef.current = doc;
          setNumPages(doc.numPages);
          setPage((prev) => Math.min(Math.max(1, prev), doc.numPages));
        } else {
          const res = await fetch(file.url);
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const arrayBuffer = await res.arrayBuffer();
          if (cancelled || !docxHostRef.current) return;
          const docxPreview = await import("docx-preview");
          docxHostRef.current.innerHTML = "";
          await docxPreview.renderAsync(arrayBuffer, docxHostRef.current, undefined, {
            className: "godekan-docx",
            inWrapper: true,
            ignoreWidth: false,
            ignoreHeight: false,
            breakPages: true,
            useBase64URL: true,
          });
        }
      } catch (err) {
        console.error("DocumentViewer load error:", err);
        if (!cancelled) {
          setError("Не удалось открыть документ в браузере. Вы можете скачать оригинал ниже.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDocument();
    return () => {
      cancelled = true;
    };
  }, [file.url, isPdf]);

  // Render active PDF page(s)
  useEffect(() => {
    if (!isPdf || loading || !pdfDocRef.current) return;
    let cancelled = false;

    async function renderSingle(pageNumber: number, canvas: HTMLCanvasElement | null) {
      if (!canvas || pageNumber < 1 || pageNumber > numPages) {
        if (canvas) {
          const ctx = canvas.getContext("2d");
          ctx?.clearRect(0, 0, canvas.width, canvas.height);
        }
        return;
      }

      const doc = pdfDocRef.current as {
        getPage: (n: number) => Promise<{
          getViewport: (opts: { scale: number }) => { width: number; height: number };
          render: (opts: {
            canvasContext: CanvasRenderingContext2D;
            canvas: HTMLCanvasElement;
            viewport: { width: number; height: number };
          }) => { promise: Promise<void>; cancel?: () => void };
        }>;
      };

      const pdfPage = await doc.getPage(pageNumber);
      if (cancelled) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = pdfPage.getViewport({ scale });
      const context = canvas.getContext("2d");
      if (!context) return;

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      await pdfPage.render({
        canvasContext: context,
        canvas,
        viewport,
      }).promise;
    }

    async function renderPages() {
      await renderSingle(page, canvasLeftRef.current);
      if (spreadMode && page + 1 <= numPages) {
        await renderSingle(page + 1, canvasRightRef.current);
      }
    }

    renderPages().catch((err) => {
      console.error("PDF render error:", err);
    });

    return () => {
      cancelled = true;
    };
  }, [isPdf, loading, numPages, page, scale, spreadMode]);

  function stepPage(delta: number) {
    const step = spreadMode ? delta * 2 : delta;
    setPage((prev) => Math.min(Math.max(1, prev + step), Math.max(1, numPages)));
  }

  return (
    <div style={{ display: "grid", gap: "0.85rem" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.65rem 0.8rem",
          borderRadius: "8px",
          border: "1px solid var(--border-stone)",
          background: "var(--bg-elevated)",
        }}
      >
        {isPdf ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
            <button
              type="button"
              className="godekan-btn"
              disabled={page <= 1}
              onClick={() => stepPage(-1)}
              style={{ minHeight: "34px", padding: "0.25rem 0.65rem" }}
            >
              ← Назад
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const target = Number(pageInput);
                if (Number.isInteger(target) && target >= 1 && target <= numPages) {
                  setPage(target);
                } else {
                  setPageInput(String(page));
                }
              }}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
            >
              <span className="godekan-meta">Стр.</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, numPages)}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                aria-label="Номер страницы"
                style={{
                  width: "58px",
                  padding: "0.25rem 0.4rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-stone)",
                  textAlign: "center",
                }}
              />
              <span className="godekan-meta">из {numPages || "…"}</span>
            </form>
            <button
              type="button"
              className="godekan-btn"
              disabled={numPages === 0 || page >= numPages}
              onClick={() => stepPage(1)}
              style={{ minHeight: "34px", padding: "0.25rem 0.65rem" }}
            >
              Вперёд →
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
            <span className="godekan-meta">Масштаб Word:</span>
            {[85, 100, 115, 130].map((pct) => (
              <button
                key={pct}
                type="button"
                className={docxZoom === pct ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
                onClick={() => setDocxZoom(pct)}
                style={{ minHeight: "32px", padding: "0.2rem 0.55rem", fontSize: "0.84rem" }}
              >
                {pct}%
              </button>
            ))}
          </div>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
          {isPdf && (
            <>
              <button
                type="button"
                className="godekan-btn"
                onClick={() => setScale((s) => Math.max(0.65, Number((s - 0.15).toFixed(2))))}
                aria-label="Уменьшить масштаб"
                style={{ minHeight: "34px", padding: "0.25rem 0.6rem" }}
              >
                −
              </button>
              <span className="godekan-meta" style={{ minWidth: "46px", textAlign: "center" }}>
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                className="godekan-btn"
                onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
                aria-label="Увеличить масштаб"
                style={{ minHeight: "34px", padding: "0.25rem 0.6rem" }}
              >
                +
              </button>
              <button
                type="button"
                className={spreadMode ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
                onClick={() => setSpreadMode((prev) => !prev)}
                style={{ minHeight: "34px", padding: "0.25rem 0.65rem", fontSize: "0.84rem" }}
              >
                {spreadMode ? "2 стр. (разворот)" : "1 стр."}
              </button>
            </>
          )}

          <button
            type="button"
            className={nightMode ? "godekan-btn godekan-btn-primary" : "godekan-btn"}
            onClick={() => setNightMode((prev) => !prev)}
            style={{ minHeight: "34px", padding: "0.25rem 0.65rem", fontSize: "0.84rem" }}
          >
            {nightMode ? "☀️ Дневной лист" : "🌙 Ночной лист"}
          </button>

          <a
            href={`${file.url}?download=1`}
            className="godekan-btn"
            style={{ minHeight: "34px", padding: "0.25rem 0.65rem", fontSize: "0.84rem" }}
          >
            Скачать {isPdf ? "PDF" : "Word"}
          </a>
        </div>
      </div>

      {loading && (
        <p className="godekan-muted" style={{ margin: 0, padding: "1.5rem 0", textAlign: "center" }}>
          Загрузка документа…
        </p>
      )}

      {error && (
        <div
          style={{
            padding: "1rem",
            borderRadius: "8px",
            border: "1px solid var(--border-stone)",
            background: "var(--bg-elevated)",
          }}
        >
          <p style={{ margin: "0 0 0.65rem", color: "#9e2a2b" }}>{error}</p>
          <a href={`${file.url}?download=1`} className="godekan-btn godekan-btn-primary">
            Скачать {file.filename}
          </a>
        </div>
      )}

      {isPdf && !error && (
        <div
          style={{
            overflowX: "auto",
            padding: "1rem",
            borderRadius: "10px",
            border: "1px solid var(--border-stone)",
            background: nightMode ? "#12100e" : "#ebe6dc",
            display: loading ? "none" : "flex",
            justifyContent: "center",
            alignItems: "flex-start",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <canvas
            ref={canvasLeftRef}
            style={{
              maxWidth: "100%",
              height: "auto",
              borderRadius: "4px",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.22)",
              filter: nightMode ? "invert(0.88) hue-rotate(180deg)" : "none",
            }}
          />
          {spreadMode && page + 1 <= numPages && (
            <canvas
              ref={canvasRightRef}
              style={{
                maxWidth: "100%",
                height: "auto",
                borderRadius: "4px",
                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.22)",
                filter: nightMode ? "invert(0.88) hue-rotate(180deg)" : "none",
              }}
            />
          )}
        </div>
      )}

      {!isPdf && !error && (
        <div
          style={{
            overflowX: "auto",
            maxHeight: "78vh",
            overflowY: "auto",
            padding: "0.75rem",
            borderRadius: "10px",
            border: "1px solid var(--border-stone)",
            background: nightMode ? "#161412" : "#ebe6dc",
            display: loading ? "none" : "block",
          }}
        >
          <div
            ref={docxHostRef}
            style={{
              zoom: `${docxZoom}%`,
              filter: nightMode ? "invert(0.88) hue-rotate(180deg)" : "none",
            }}
          />
        </div>
      )}
    </div>
  );
}
