import { describe, it, expect } from "vitest";
import {
  validateCabinetWorkInput,
  validateCabinetProfileInput,
} from "@/lib/cabinet/validation";

describe("cabinet validation", () => {
  it("validates work input and rejects invalid language or over-limit short format", () => {
    const ok = validateCabinetWorkInput({
      title: "Къибла Ӏали",
      body: "Короткий рассказ о горах.",
      genre: "short",
      language: "avar",
      status: "draft",
    });
    expect(ok.valid).toBe(true);

    const badLang = validateCabinetWorkInput({
      title: "Заголовок",
      body: "Текст",
      genre: "prose",
      language: "klingon",
      status: "draft",
    });
    expect(badLang.valid).toBe(false);

    const tooLongShort = validateCabinetWorkInput({
      title: "Длинный малый формат",
      body: "А".repeat(1201),
      genre: "short",
      language: "russian",
      status: "published",
    });
    expect(tooLongShort.valid).toBe(false);
  });

  it("validates profile input and rejects empty name", () => {
    expect(validateCabinetProfileInput({ name: "   ", bio: "О себе" }).valid).toBe(false);
    expect(
      validateCabinetProfileInput({ name: "Расул", bio: "Поэт", aulOrigin: "Хунзах" }).valid,
    ).toBe(true);
  });
});
