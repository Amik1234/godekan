import { WORK_GENRES, type WorkGenre, type WorkStatus } from "@/collections/Works";
import { LANGUAGES, type LanguageSlug } from "@/lib/languages";
import { validateShortFormat } from "@/lib/validation/workRules";

export interface CabinetWorkPayload {
  title: string;
  body: string;
  genre: WorkGenre;
  language: LanguageSlug;
  status: WorkStatus;
  originalWork: number | null;
  coverImage: number | null;
  sourceFile: number | null;
}

export interface CabinetProfilePayload {
  name: string;
  bio: string;
  aulOrigin: string;
}

const VALID_GENRES = new Set<string>(WORK_GENRES.map((g) => g.slug));
const VALID_LANGUAGES = new Set<string>(LANGUAGES.map((l) => l.slug));

export function validateCabinetWorkInput(raw: Record<string, unknown>):
  | { valid: true; data: CabinetWorkPayload }
  | { valid: false; error: string } {
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const body = typeof raw.body === "string" ? raw.body.trim() : "";
  const genre = typeof raw.genre === "string" ? raw.genre : "";
  const language = typeof raw.language === "string" ? raw.language : "";
  const status: WorkStatus =
    raw.status === "published"
      ? "published"
      : raw.status === "pending"
        ? "pending"
        : "draft";

  if (!title) {
    return { valid: false, error: "Укажите название произведения." };
  }
  if (!body) {
    return { valid: false, error: "Текст произведения не может быть пустым." };
  }
  if (!VALID_GENRES.has(genre)) {
    return { valid: false, error: "Выбран некорректный жанр." };
  }
  if (!VALID_LANGUAGES.has(language)) {
    return { valid: false, error: "Выбран некорректный языковой раздел." };
  }

  if (genre === "short") {
    const shortCheck = validateShortFormat(body);
    if (!shortCheck.valid) {
      return {
        valid: false,
        error: `Малый формат («Слово у очага») не должен превышать 1200 символов (сейчас ${shortCheck.charCount}).`,
      };
    }
  }

  const rawOriginal = raw.originalWork;
  const parsedOriginal =
    rawOriginal === null || rawOriginal === undefined || rawOriginal === ""
      ? null
      : Number(rawOriginal);
  const originalWork =
    parsedOriginal !== null && Number.isInteger(parsedOriginal) && parsedOriginal > 0
      ? parsedOriginal
      : null;

  const rawCover = raw.coverImage;
  const parsedCover =
    rawCover === null || rawCover === undefined || rawCover === ""
      ? null
      : Number(rawCover);
  const coverImage =
    parsedCover !== null && Number.isInteger(parsedCover) && parsedCover > 0
      ? parsedCover
      : null;

  const rawSourceFile = raw.sourceFile;
  const parsedSourceFile =
    rawSourceFile === null || rawSourceFile === undefined || rawSourceFile === ""
      ? null
      : Number(rawSourceFile);
  const sourceFile =
    parsedSourceFile !== null &&
    Number.isInteger(parsedSourceFile) &&
    parsedSourceFile > 0
      ? parsedSourceFile
      : null;

  return {
    valid: true,
    data: {
      title,
      body,
      genre: genre as WorkGenre,
      language: language as LanguageSlug,
      status,
      originalWork,
      coverImage,
      sourceFile,
    },
  };
}

export function validateCabinetProfileInput(raw: Record<string, unknown>):
  | { valid: true; data: CabinetProfilePayload }
  | { valid: false; error: string } {
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const bio = typeof raw.bio === "string" ? raw.bio.trim() : "";
  const aulOrigin = typeof raw.aulOrigin === "string" ? raw.aulOrigin.trim() : "";

  if (!name) {
    return { valid: false, error: "Имя или псевдоним не могут быть пустыми." };
  }
  if (name.length > 80) {
    return { valid: false, error: "Имя не должно превышать 80 символов." };
  }

  return {
    valid: true,
    data: { name, bio, aulOrigin },
  };
}
