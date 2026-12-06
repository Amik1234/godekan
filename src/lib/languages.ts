export const LANGUAGES = [
  { slug: "russian", label: "Русский" },
  { slug: "tabasaran", label: "Табасаранский" },
  { slug: "avar", label: "Аварский" },
  { slug: "lezgin", label: "Лезгинский" },
  { slug: "dargin", label: "Даргинский" },
  { slug: "azerbaijani", label: "Азербайджанский" },
  { slug: "kumyk", label: "Кумыкский" },
  { slug: "lak", label: "Лакский" },
  { slug: "other", label: "Другой язык" },
] as const;

export type LanguageSlug = (typeof LANGUAGES)[number]["slug"];

export const LANGUAGE_LABELS: Record<LanguageSlug, string> = Object.fromEntries(
  LANGUAGES.map((lang) => [lang.slug, lang.label]),
) as Record<LanguageSlug, string>;
