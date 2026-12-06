export const READER_FONT_SIZE_MIN = 16;
export const READER_FONT_SIZE_MAX = 24;
export const READER_FONT_SIZE_DEFAULT = 18;
export const READER_FONT_STORAGE_KEY = "godekan_reader_font_size";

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
