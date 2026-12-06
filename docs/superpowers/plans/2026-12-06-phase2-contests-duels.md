# «Бумажный годекан» – План реализации Этапа 2 (Конкурсы, Дуэли 2.0 и Турниры)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` (recommended) or `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Добавить в «Бумажный годекан» слепые литературные конкурсы, систему «Дуэли 2.0» с рангами участников, Зал славы и командные турниры.

**Architecture:** Расширяем существующее приложение Next.js + Payload CMS v3 + PostgreSQL новыми коллекциями (`Contests`, `ContestEntries`, `ContestVotes`, `Duels`, `Tournaments`), чистыми доменными модулями в `src/lib/` с TDD-тестами и серверными/клиентскими страницами в стилистике горских аулов и годекана.

**Tech Stack:** Next.js 16 (App Router, `--webpack`), TypeScript, Payload CMS v3, PostgreSQL 16, Vitest.

**Spec:** [2026-12-06-bumazhny-godekan-design.md](file:///Users/gagai/moiproecti/Бумажный%20годекан/docs/superpowers/specs/2026-12-06-bumazhny-godekan-design.md)

## Global Constraints

- Интерфейс портала (навигация, кнопки, системные сообщения, админка) – только на русском языке.
- В слепых конкурсах голосуют **все зарегистрированные читатели** (кроме голосования автора за свою работу).
- До объявления результатов конкурса (`stage !== "finished"`) имена авторов работ и конкурсные отзывы **не должны** попадать в публичные ответы API или HTML.
- В дуэлях тему задают **сами участники** по договоренности; администрация вмешивается только при спорах.
- 5 рангов годекана: `Путник`, `Рассказчик`, `Мастер слова`, `Сказитель`, `Аксакал годекана`.
- Без длинного тире (`—`, U+2014) в интерфейсе и текстах.

## Review Focus

- **Утечка анонимности в слепых конкурсах:** при `stage === "voting"` DTO и `GET`-маршруты не должны отдавать `author` или чужие `reviewText` обычным читателям/авторам. (Тест в Task 1)
- **Само-голосование и повторное голосование в конкурсах и дуэлях:** автор не может голосовать за свою работу или за себя в дуэли, а повторный голос обновляет или отклоняется без накрутки. (Тесты в Task 1 и Task 3)
- **Просрочка таймера сдачи в дуэли:** попытка отправить текст дуэли после `submissionDeadline` должна отклоняться. (Тест в Task 3)
- **Корректный подсчет очков и рангов:** отрицательные очки или нулевые матчи не должны ломать `resolveGodekanRank` или турнирную таблицу. (Тесты в Task 3 и Task 5)
- **Офлайн-устойчивость SSR:** новые страницы `/contests`, `/duels`, `/hall-of-fame`, `/tournaments` используют `force-dynamic` и не падают при недоступности БД. (Проверка сборки в Task 5)

---

### Task 1: Ядро слепых конкурсов и защита анонимности

**Files:**
- Create: `src/lib/contests/rules.ts`
- Create: `src/collections/Contests.ts`
- Create: `src/collections/ContestEntries.ts`
- Create: `src/collections/ContestVotes.ts`
- Modify: `src/payload.config.ts`
- Test: `tests/unit/contestRules.test.ts`

**Interfaces:**
- Consumes: `Users`, `LANGUAGES` (`@/lib/languages`), `isModeratorOrAdmin` (`@/lib/access/roles`)
- Produces:
  - `ContestStage = "submissions" | "voting" | "finished"`
  - `canCastContestVote(params: { userId: string; entryAuthorId: string; stage: ContestStage }): boolean`
  - `maskBlindEntry<T extends { author?: unknown }>(entry: T, stage: ContestStage, isModerator: boolean): Omit<T, "author"> & { author: T["author"] | null }`
  - `computeContestStandings(entries: Array<{ id: string; title: string }>, votes: Array<{ entryId: string; score: number }>): Array<{ entryId: string; title: string; avgScore: number; voteCount: number }>`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { canCastContestVote, maskBlindEntry, computeContestStandings } from "@/lib/contests/rules";

describe("blind contest rules", () => {
  it("blocks self-voting and voting outside voting stage", () => {
    expect(canCastContestVote({ userId: "u1", entryAuthorId: "u1", stage: "voting" })).toBe(false);
    expect(canCastContestVote({ userId: "u2", entryAuthorId: "u1", stage: "submissions" })).toBe(false);
    expect(canCastContestVote({ userId: "u2", entryAuthorId: "u1", stage: "voting" })).toBe(true);
  });

  it("masks author before finished stage for non-moderators", () => {
    const masked = maskBlindEntry({ id: "e1", title: "Текст", author: "u1" }, "voting", false);
    expect(masked.author).toBeNull();
    const revealed = maskBlindEntry({ id: "e1", title: "Текст", author: "u1" }, "finished", false);
    expect(revealed.author).toBe("u1");
  });

  it("computes average score standings cleanly", () => {
    const standings = computeContestStandings(
      [{ id: "e1", title: "А" }, { id: "e2", title: "Б" }],
      [{ entryId: "e1", score: 8 }, { entryId: "e1", score: 10 }, { entryId: "e2", score: 7 }],
    );
    expect(standings[0]).toEqual({ entryId: "e1", title: "А", avgScore: 9, voteCount: 2 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/unit/contestRules.test.ts` -> Expected: FAIL.

- [ ] **Step 3: Implement `rules.ts`, `Contests.ts`, `ContestEntries.ts`, `ContestVotes.ts` and register in `payload.config.ts`**

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/unit/contestRules.test.ts` -> Expected: PASS.

- [ ] **Step 5: Commit**
```bash
git add src/lib/contests/ src/collections/Contest*.ts src/payload.config.ts tests/unit/contestRules.test.ts
git commit -m "feat: add blind contests collections and anonymity rules"
```

---

### Task 2: Интерфейс конкурсов и API голосования (`/contests`, `/contests/[slug]`)

**Files:**
- Create: `src/lib/contests/queries.ts`
- Create: `src/app/api/contests/[id]/entries/route.ts`
- Create: `src/app/api/contests/[id]/vote/route.ts`
- Create: `src/components/ContestBoard.tsx`
- Create: `src/app/(site)/contests/page.tsx`
- Create: `src/app/(site)/contests/[slug]/page.tsx`
- Test: `tests/unit/contestQueries.test.ts`

**Interfaces:**
- Consumes: `Contests`, `ContestEntries`, `ContestVotes`, `maskBlindEntry`, `canCastContestVote`, `computeContestStandings`
- Produces:
  - `projectContestEntriesForViewer(entries, votes, stage, viewerId, isModerator)` (скрывает авторов и чужие отзывы до `finished`)
  - `POST /api/contests/[id]/entries` (подача работы в этапе `submissions`)
  - `POST /api/contests/[id]/vote` (оценка 1..10 и отзыв в этапе `voting`)

- [ ] **Step 1: Write the failing test** (`tests/unit/contestQueries.test.ts` для `projectContestEntriesForViewer` – проверка, что чужие отзывы скрыты в `voting` и видны в `finished`).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `queries.ts`, API routes, `ContestBoard.tsx`, and `/contests` pages**
- [ ] **Step 4: Run test to verify it passes** (`npx vitest run tests/unit/contestQueries.test.ts && npm run typecheck`)
- [ ] **Step 5: Commit**

---

### Task 3: Ядро «Дуэлей 2.0» и система рангов годекана

**Files:**
- Create: `src/lib/duels/rules.ts`
- Create: `src/collections/Duels.ts`
- Modify: `src/payload.config.ts`
- Test: `tests/unit/duelRules.test.ts`

**Interfaces:**
- Consumes: `Users`, `GODEKAN_RANKS` (`@/lib/access/roles`)
- Produces:
  - `DuelStatus = "open" | "writing" | "voting" | "finished" | "cancelled"`
  - `canAcceptDuel(params: { challengerId: string; userId: string; status: DuelStatus }): boolean`
  - `isSubmissionExpired(deadlineIso: string, nowIso: string): boolean`
  - `resolveGodekanRank(points: number): GodekanRank` (5 ступеней: `Путник` -> `Рассказчик` -> `Мастер слова` -> `Сказитель` -> `Аксакал годекана`)

- [ ] **Step 1: Write the failing test** (`tests/unit/duelRules.test.ts` для `canAcceptDuel`, `isSubmissionExpired`, `resolveGodekanRank`).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `src/lib/duels/rules.ts` and `src/collections/Duels.ts`**
- [ ] **Step 4: Run test to verify it passes**
- [ ] **Step 5: Commit**

---

### Task 4: Арена дуэлей, таблица и Зал славы (`/duels`, `/duels/[id]`, `/hall-of-fame`)

**Files:**
- Create: `src/lib/duels/queries.ts`
- Create: `src/app/api/duels/route.ts`
- Create: `src/app/api/duels/[id]/route.ts`
- Create: `src/app/api/duels/[id]/vote/route.ts`
- Create: `src/components/DuelArena.tsx`
- Create: `src/app/(site)/duels/page.tsx`
- Create: `src/app/(site)/duels/[id]/page.tsx`
- Create: `src/app/(site)/hall-of-fame/page.tsx`
- Test: `tests/unit/duelQueries.test.ts`

**Interfaces:**
- Consumes: `Duels`, `canAcceptDuel`, `isSubmissionExpired`, `resolveGodekanRank`
- Produces:
  - `computeDuelLeaderboard(duels, users)` (очки, победы, ничьи, ранг)
  - API создания вызова, принятия дуэли/согласования темы, сдачи текста и голосования

- [ ] **Step 1: Write the failing test** (`tests/unit/duelQueries.test.ts` для `computeDuelLeaderboard`).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `queries.ts`, duel API routes, `DuelArena.tsx`, and `/duels`, `/hall-of-fame` pages**
- [ ] **Step 4: Run test to verify it passes** (`npx vitest run && npm run typecheck`)
- [ ] **Step 5: Commit**

---

### Task 5: Командные турниры, навигация в шапке и миграция БД

**Files:**
- Create: `src/lib/tournaments/rules.ts`
- Create: `src/lib/tournaments/queries.ts`
- Create: `src/collections/Tournaments.ts`
- Create: `src/app/(site)/tournaments/page.tsx`
- Create: `src/app/(site)/tournaments/[slug]/page.tsx`
- Modify: `src/components/Header.tsx`
- Modify: `src/payload.config.ts`
- Test: `tests/unit/tournamentRules.test.ts`

**Interfaces:**
- Consumes: `Duels`, `Users`, `computeDuelLeaderboard`
- Produces:
  - `computeTeamStandings(teams, matches)` (сортировка команд по очкам и разнице побед)
  - Обновленная навигация в `Header.tsx` («Конкурсы», «Дуэли», «Турниры», «Зал славы»)
  - Новая миграция Payload в `src/migrations/`

- [ ] **Step 1: Write the failing test** (`tests/unit/tournamentRules.test.ts` для `computeTeamStandings`).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `Tournaments`, `/tournaments` pages, update `Header.tsx` and generate migration**
- [ ] **Step 4: Run full verification** (`npx vitest run && npm run typecheck && npx next build --webpack`)
- [ ] **Step 5: Commit**
