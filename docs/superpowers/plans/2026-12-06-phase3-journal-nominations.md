# «Бумажный годекан» – План реализации Этапа 3 (Журнал, Сборники, Номинации и Доска почета)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` (recommended) or `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Добавить в «Бумажный годекан» периодические выпуски онлайн-журнала с выгрузкой электронных сборников (EPUB и печатный PDF-вид), ежегодные номинации и Доску почета.

**Architecture:** Расширяем существующий монолит Next.js + Payload CMS v3 + PostgreSQL новыми коллекциями (`JournalIssues`, `Nominations`), чистым генератором электронных сборников в `src/lib/journal/exporter.ts` (без тяжелых внешних бинарников для надежной работы в Docker) и динамическими страницами `/journal`, `/nominations`, `/honor-board`.

**Tech Stack:** Next.js 16 (App Router, `--webpack`), TypeScript, Payload CMS v3, PostgreSQL 16, Vitest.

**Spec:** [2026-12-06-bumazhny-godekan-design.md](file:///Users/gagai/moiproecti/Бумажный%20годекан/docs/superpowers/specs/2026-12-06-bumazhny-godekan-design.md)

## Global Constraints

- Интерфейс портала (навигация, кнопки, системные сообщения, админка) – только на русском языке.
- Без длинного тире (`—`, U+2014) в интерфейсе, сгенерированных сборниках и текстах.
- Все новые страницы используют `export const dynamic = "force-dynamic"` и корректно обрабатывают недоступность БД (`{ unavailable: true }`).
- Экспорт сборников (`/api/journal/[slug]/export`) разрешен только для опубликованных выпусков (`status === "published"`) и экранирует пользовательский HTML/XML (защита от XSS/XML-инъекций).

## Review Focus

- **XSS / XML-инъекция при экспорте EPUB и печатного HTML:** заголовки, имена авторов и тексты произведений с `<`, `>`, `&`, `"` должны строго экранироваться до сборки XHTML/HTML. (Тест в Task 1)
- **Утечка черновиков журнала через `/api/journal/[slug]/export`:** запрос экспорта для выпуска со статусом `draft` должен возвращать 404 для обычных пользователей. (Тест в Task 2)
- **Пустые выпуски и пустые номинации:** выпуск без произведений или год без победителей не должны ломать экспорт, группировку или рендеринг. (Тесты в Task 1 и Task 3)
- **Редкие дагестанские символы (`Ӏ`, диграфы) в EPUB и печатном HTML:** UTF-8 кодировка и корректные XML-заголовки обязательны. (Тест в Task 1)

---

### Task 1: Выпуски журнала и генератор электронных сборников (EPUB + печатный HTML/PDF)

**Files:**
- Create: `src/collections/JournalIssues.ts`
- Create: `src/lib/journal/exporter.ts`
- Create: `src/lib/journal/queries.ts`
- Modify: `src/payload.config.ts`
- Test: `tests/unit/journalExporter.test.ts`

**Interfaces:**
- Consumes: `Works`, `Users`, `isModeratorOrAdmin` (`@/lib/access/roles`), `LANGUAGES` (`@/lib/languages`), `slugifyTitle` (`@/lib/validation/workRules`)
- Produces:
  - `JournalIssues` collection (`title`, `slug`, `issueNumber`, `publishedAt`, `status: "draft" | "published"`, `editorialNote`, `works`)
  - `escapeXml(input: string): string`
  - `buildIssuePrintableHtml(issue: ExportableIssue): string`
  - `buildIssueEpubBuffer(issue: ExportableIssue): Uint8Array` (валидный ZIP/EPUB-архив с `mimetype`, `META-INF/container.xml`, `OEBPS/content.opf`, `OEBPS/toc.ncx` и главами в UTF-8)

- [ ] **Step 1: Write the failing test** (`tests/unit/journalExporter.test.ts` – проверка `escapeXml`, `buildIssuePrintableHtml` с редкой кириллицей `Ӏ` и XSS-экранированием, и `buildIssueEpubBuffer` на наличие `PK` ZIP-заголовка и `mimetype`).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `JournalIssues.ts`, `exporter.ts`, `queries.ts` and register in `payload.config.ts`**
- [ ] **Step 4: Run test to verify it passes** (`npx vitest run tests/unit/journalExporter.test.ts && npm run typecheck`)
- [ ] **Step 5: Commit**

---

### Task 2: Страницы онлайн-журнала и API скачивания сборников (`/journal`, `/journal/[slug]`, `/api/journal/[slug]/export`)

**Files:**
- Create: `src/app/api/journal/[slug]/export/route.ts`
- Create: `src/app/(site)/journal/page.tsx`
- Create: `src/app/(site)/journal/[slug]/page.tsx`
- Test: `tests/unit/journalQueries.test.ts`

**Interfaces:**
- Consumes: `JournalIssues`, `listPublishedIssues`, `getPublishedIssueBySlug`, `buildIssuePrintableHtml`, `buildIssueEpubBuffer`
- Produces:
  - `GET /api/journal/[slug]/export?format=epub|html` (`404` для черновиков, `Content-Disposition: attachment`)
  - Страницы `/journal` и `/journal/[slug]` на русском языке

- [ ] **Step 1: Write the failing test** (`tests/unit/journalQueries.test.ts` для маппинга и фильтрации опубликованных выпусков).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement export route and `/journal` pages**
- [ ] **Step 4: Run test to verify it passes** (`npx vitest run && npm run typecheck`)
- [ ] **Step 5: Commit**

---

### Task 3: Ежегодные номинации и Доска почета (`Nominations`, `/nominations`, `/honor-board`)

**Files:**
- Create: `src/collections/Nominations.ts`
- Create: `src/lib/nominations/queries.ts`
- Create: `src/app/(site)/nominations/page.tsx`
- Create: `src/app/(site)/honor-board/page.tsx`
- Modify: `src/payload.config.ts`
- Test: `tests/unit/nominationQueries.test.ts`

**Interfaces:**
- Consumes: `Users`, `Works`, `isModeratorOrAdmin`, `getHallOfFame` (`@/lib/duels/queries`)
- Produces:
  - `Nominations` collection (`year`, `title`, `slug`, `description`, `status: "open" | "closed"`, `nominees: Array<{ work, author, isWinner, citation }>`)
  - `groupNominationsByYear(nominations)` (сортировка по году убыванием, победители выделены первыми)
  - Страницы `/nominations` и `/honor-board`

- [ ] **Step 1: Write the failing test** (`tests/unit/nominationQueries.test.ts` для `groupNominationsByYear`).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `Nominations.ts`, `queries.ts`, `/nominations` and `/honor-board` pages**
- [ ] **Step 4: Run test to verify it passes** (`npx vitest run && npm run typecheck`)
- [ ] **Step 5: Commit**

---

### Task 4: Навигация в шапке, витрина журнала на главной и миграция БД

**Files:**
- Modify: `src/components/Header.tsx`
- Modify: `src/app/(site)/page.tsx`
- Create/Update: `src/migrations/` (новая миграция `npx payload migrate:create` + `npx payload migrate`)

**Interfaces:**
- Consumes: `listPublishedIssues`
- Produces:
  - Ссылки `Журнал` (`/journal`), `Номинации` (`/nominations`), `Доска почета` (`/honor-board`) в `Header.tsx`
  - Блок «Свежий выпуск журнала» на главной `/`
  - Примененная миграция PostgreSQL

- [ ] **Step 1: Update `Header.tsx` and `src/app/(site)/page.tsx`**
- [ ] **Step 2: Generate and apply PostgreSQL migration** (`npx payload migrate:create --force-accept-warning && npx payload migrate`)
- [ ] **Step 3: Run full verification** (`npx vitest run && npm run typecheck && npx next build --webpack`)
- [ ] **Step 4: Commit**
