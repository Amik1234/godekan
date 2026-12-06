const UPPER_PALOCHKA = "\u04C0"; // Ӏ
const LOWER_PALOCHKA = "\u04CF"; // ӏ

/**
 * Normalizes whitespace and unifies lowercase palochka (ӏ) to uppercase (Ӏ).
 */
export function normalizeDagestaniQuery(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\u04CF/g, UPPER_PALOCHKA);
}

/**
 * Expands a query into palochka variants (Ӏ and ӏ) so PostgreSQL ILIKE
 * matches regardless of which Unicode codepoint the author typed.
 */
export function expandDagestaniVariants(raw: string): string[] {
  const normalized = normalizeDagestaniQuery(raw);
  if (!normalized) {
    return [];
  }
  const variants = new Set<string>([normalized]);
  if (normalized.includes(UPPER_PALOCHKA)) {
    variants.add(normalized.replaceAll(UPPER_PALOCHKA, LOWER_PALOCHKA));
  }
  return Array.from(variants);
}
