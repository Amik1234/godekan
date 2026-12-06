export const READER_FONT_SIZE_MIN = 16;
export const READER_FONT_SIZE_MAX = 24;
export const READER_FONT_SIZE_DEFAULT = 18;
export const READER_FONT_STORAGE_KEY = "godekan_reader_font_size";
export const READER_THEME_STORAGE_KEY = "godekan_reader_theme";
export const READER_LINE_HEIGHT_STORAGE_KEY = "godekan_reader_line_height";

export type ReaderTheme = "paper" | "white" | "night";
export type ReaderLineHeight = 1.5 | 1.8 | 2.1;

export interface ReaderChapter {
  id: string;
  title: string;
  content: string;
}

/**
 * Clamps the reader font size in pixels to the comfortable reading range (16..24 px).
 */
export function clampReaderFontSize(sizePx: number): number {
  if (!Number.isFinite(sizePx)) {
    return READER_FONT_SIZE_DEFAULT;
  }
  const rounded = Math.round(sizePx);
  if (rounded < READER_FONT_SIZE_MIN) return READER_FONT_SIZE_MIN;
  if (rounded > READER_FONT_SIZE_MAX) return READER_FONT_SIZE_MAX;
  return rounded;
}

const CHAPTER_MARKER_RE =
  /^(?:#{1,3}\s+(.+)|((?:Глава|Часть|Пролог|Эпилог|Раздел|Песнь)(?:$|\s|[:.\-–]).*)|([IVXLCDM]{1,6}[.)]?))$/i;

function isChapterHeading(trimmedLine: string): string | null {
  const match = trimmedLine.match(CHAPTER_MARKER_RE);
  if (!match) return null;
  if (match[3]) {
    // Roman numeral marker is case-sensitive uppercase to avoid matching lowercase words.
    if (!/^[IVXLCDM]{1,6}[.)]?$/.test(trimmedLine)) {
      return null;
    }
    return trimmedLine;
  }
  return (match[1] ?? match[2] ?? trimmedLine).trim();
}

/**
 * Splits a work body into chapters when markdown headings or Russian chapter markers are present.
 */
export function parseWorkChapters(body: string): ReaderChapter[] {
  const lines = body.split(/\r?\n/);
  const sections: Array<{ title: string | null; lines: string[] }> = [];
  let current: { title: string | null; lines: string[] } = { title: null, lines: [] };

  for (const line of lines) {
    const trimmed = line.trim();
    const heading = isChapterHeading(trimmed);
    if (heading) {
      if (current.title !== null || current.lines.some((l) => l.trim().length > 0)) {
        sections.push(current);
      }
      current = { title: heading, lines: [] };
    } else {
      current.lines.push(line);
    }
  }

  if (current.title !== null || current.lines.some((l) => l.trim().length > 0)) {
    sections.push(current);
  }

  if (sections.length === 0) {
    return [{ id: "chapter-1", title: "Текст", content: body }];
  }

  return sections.map((sec, index) => ({
    id: `chapter-${index + 1}`,
    title: sec.title ?? (index === 0 ? "Начало" : `Глава ${index + 1}`),
    content: sec.lines.join("\n").trim(),
  }));
}

/**
 * Estimates reading time in minutes (minimum 1 minute, ~180 words/minute).
 */
export function estimateReadingTimeMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 1;
  return Math.max(1, Math.ceil(words.length / 180));
}
