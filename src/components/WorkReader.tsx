"use client";

import { useEffect, useState } from "react";
import {
  READER_FONT_SIZE_DEFAULT,
  READER_FONT_SIZE_MAX,
  READER_FONT_SIZE_MIN,
  READER_FONT_STORAGE_KEY,
  clampReaderFontSize,
} from "@/lib/readerPrefs";

interface WorkReaderProps {
  body: string;
}

export function WorkReader({ body }: WorkReaderProps) {
  const [fontSize, setFontSize] = useState<number>(READER_FONT_SIZE_DEFAULT);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(READER_FONT_STORAGE_KEY);
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed)) {
          setFontSize(clampReaderFontSize(parsed));
        }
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
      // Ignore storage access errors in restricted environments.
    }
  }

  return (
    <div>
      <div
        className="godekan-reader-toolbar"
        role="region"
        aria-label="Настройки чтения"
      >
        <span className="godekan-meta">
          Размер шрифта для чтения: <strong>{fontSize} px</strong>
        </span>

        <div className="godekan-reader-controls">
          <button
            type="button"
            className="godekan-reader-btn"
            onClick={() => updateFontSize(fontSize - 1)}
            disabled={fontSize <= READER_FONT_SIZE_MIN}
            aria-label="Уменьшить размер шрифта"
            title="Уменьшить шрифт"
          >
            A-
          </button>
          <button
            type="button"
            className="godekan-reader-btn"
            onClick={() => updateFontSize(READER_FONT_SIZE_DEFAULT)}
            disabled={fontSize === READER_FONT_SIZE_DEFAULT}
            aria-label="Сбросить размер шрифта"
            title="Размер по умолчанию"
          >
            18 px
          </button>
          <button
            type="button"
            className="godekan-reader-btn"
            onClick={() => updateFontSize(fontSize + 1)}
            disabled={fontSize >= READER_FONT_SIZE_MAX}
            aria-label="Увеличить размер шрифта"
            title="Увеличить шрифт"
          >
            A+
          </button>
        </div>
      </div>

      <div
        style={{
          whiteSpace: "pre-wrap",
          fontFamily: "var(--font-serif)",
          fontSize: `${fontSize}px`,
          lineHeight: 1.8,
          color: "var(--ink-primary)",
        }}
      >
        {body}
      </div>
    </div>
  );
}
