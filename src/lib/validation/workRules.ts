export interface ShortFormatValidationResult {
  valid: boolean;
  charCount: number;
  sentenceCount: number;
}

const DEFAULT_SHORT_FORMAT_MAX_CHARS = 1200;

/**
 * Validates short-format literary works by character length and sentence count.
 */
export function validateShortFormat(
  text: string,
  maxChars: number = DEFAULT_SHORT_FORMAT_MAX_CHARS,
): ShortFormatValidationResult {
  const trimmed = text.trim();
  const charCount = trimmed.length;

  if (charCount === 0) {
    return { valid: false, charCount: 0, sentenceCount: 0 };
  }

  const sentences = trimmed
    .split(/[.!?…]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const sentenceCount = sentences.length;
  const valid = charCount <= maxChars && sentenceCount >= 1;

  return { valid, charCount, sentenceCount };
}

const DAGESTANI_DIGRAPHS: Array<[string, string]> = [
  ["гъ", "gh"],
  ["гь", "h"],
  ["гӀ", "gh"],
  ["гӏ", "gh"],
  ["къ", "q"],
  ["кь", "q"],
  ["кӀ", "k"],
  ["кӏ", "k"],
  ["пӀ", "p"],
  ["пӏ", "p"],
  ["тӀ", "t"],
  ["тӏ", "t"],
  ["хъ", "kh"],
  ["хь", "h"],
  ["хӀ", "h"],
  ["хӏ", "h"],
  ["цӀ", "ts"],
  ["цӏ", "ts"],
  ["чӀ", "ch"],
  ["чӏ", "ch"],
  ["уь", "u"],
  ["оь", "o"],
  ["аь", "a"],
];

const CHAR_MAP: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
  Ӏ: "",
  ӏ: "",
  ə: "e",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "sh",
  ü: "u",
  ç: "ch",
};

/**
 * Transliterates a title (including Dagestani palochka and digraphs) into a URL-safe slug.
 */
export function slugifyTitle(title: string): string {
  let normalized = title.toLowerCase().trim();

  for (const [digraph, replacement] of DAGESTANI_DIGRAPHS) {
    normalized = normalized.replaceAll(digraph, replacement);
  }

  let transliterated = "";
  for (const char of normalized) {
    if (char in CHAR_MAP) {
      transliterated += CHAR_MAP[char];
    } else {
      transliterated += char;
    }
  }

  return transliterated
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
