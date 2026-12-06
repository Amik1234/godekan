# «Бумажный годекан» – План реализации Этапа 4 (Личный кабинет автора и Поиск)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` or `subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Добавить личный кабинет автора (`/cabinet`) для публикации произведений, управления черновиками и редактирования профиля прямо на сайте, а также поиск по произведениям и авторам (`/search`) с поддержкой дагестанской кириллицы.

**Architecture:** Используем серверные/клиентские компоненты Next.js и существующие коллекции Payload CMS (`Works`, `Users`) через `overrideAccess: false` и новые Route Handlers `/api/cabinet/*`, а также поисковый модуль `src/lib/search/` с нормализацией редких символов (`Ӏ` / `ӏ`) и PostgreSQL-запросами.

**Tech Stack:** Next.js 16 (App Router, `--webpack`), TypeScript, Payload CMS v3, PostgreSQL 16, Vitest.

## Global Constraints

- Интерфейс портала – только на русском языке, без длинного тире (`—`, U+2014).
- Все запросы к Payload от имени пользователя выполняются с `overrideAccess: false` и `user`.
- При `status >= 500` API-маршруты возвращают только русскоязычное fallback-сообщение, не раскрывая внутренние ошибки.
- Поиск работает по опубликованным произведениям (`status === "published"`) и профилям пользователей, корректно обрабатывая палочку (`Ӏ` U+04C0 и `ӏ` U+04CF) и диграфы (`гъ`, `къ`, `кь`, `хъ`).

---

### Task 1: API личного кабинета (`/api/cabinet/works`, `/api/cabinet/works/[id]`, `/api/cabinet/profile`)

**Files:**
- Create: `src/lib/cabinet/validation.ts`
- Create: `src/app/api/cabinet/works/route.ts`
- Create: `src/app/api/cabinet/works/[id]/route.ts`
- Create: `src/app/api/cabinet/profile/route.ts`
- Test: `tests/unit/cabinetValidation.test.ts`

**Interfaces:**
- Consumes: `Works`, `Users`, `LANGUAGES` (`@/lib/languages`), `validateShortFormat` (`@/lib/validation/workRules`), `canPublishWork` (`@/lib/access/roles`)
- Produces:
  - `validateCabinetWorkInput(input)` (проверяет заголовок, текст, язык, жанр и лимит малого формата)
  - `validateCabinetProfileInput(input)` (проверяет `name`, `bio`, `aulOrigin`)
  - `POST /api/cabinet/works`, `PATCH/DELETE /api/cabinet/works/[id]`, `PATCH /api/cabinet/profile`

- [ ] **Step 1: Write failing test** (`tests/unit/cabinetValidation.test.ts`)
- [ ] **Step 2: Run test to verify RED**
- [ ] **Step 3: Implement validation and API routes**
- [ ] **Step 4: Run test & typecheck to verify GREEN**
- [ ] **Step 5: Commit**

---

### Task 2: Страница личного кабинета (`/cabinet`) и навигация

**Files:**
- Create: `src/lib/cabinet/queries.ts`
- Create: `src/components/AuthorCabinet.tsx`
- Create: `src/app/(site)/cabinet/page.tsx`
- Modify: `src/components/Header.tsx`

**Interfaces:**
- Consumes: `Works`, `Users`, `/api/cabinet/*`
- Produces:
  - `getCabinetDataForUser(user)` (список своих произведений всех статусов + данные профиля)
  - Страница `/cabinet` с вкладками «Мои произведения», «Новое произведение», «Мой профиль»
  - Ссылка `Кабинет` (`/cabinet`) в `Header.tsx`

- [ ] **Step 1: Implement `queries.ts`, `AuthorCabinet.tsx`, `/cabinet/page.tsx` and update `Header.tsx`**
- [ ] **Step 2: Run `npm run typecheck`**
- [ ] **Step 3: Commit**

---

### Task 3: Поиск по текстам и авторам (`/search`) с поддержкой дагестанских символов

**Files:**
- Create: `src/lib/search/normalize.ts`
- Create: `src/lib/search/queries.ts`
- Create: `src/app/(site)/search/page.tsx`
- Modify: `src/components/Header.tsx`
- Test: `tests/unit/searchNormalize.test.ts`

**Interfaces:**
- Consumes: `Works`, `Users`, `LANGUAGES`
- Produces:
  - `normalizeDagestaniQuery(raw: string): string` (нормализация пробелов и вариантов палочки `ӏ` -> `Ӏ`, генерация вариантов поиска)
  - `searchCatalog(params: { query: string; language?: string })` (поиск по опубликованным `Works` и `Users`)
  - Страница `/search` с формой поиска, фильтром по 9 языкам и выдачей по двум блокам («Произведения» и «Авторы»)
  - Ссылка `Поиск` (`/search`) в `Header.tsx`

- [ ] **Step 1: Write failing test** (`tests/unit/searchNormalize.test.ts`)
- [ ] **Step 2: Run test to verify RED**
- [ ] **Step 3: Implement `normalize.ts`, `queries.ts`, `/search/page.tsx`, update `Header.tsx`**
- [ ] **Step 4: Run full verification** (`npx vitest run && npm run typecheck && npx next build --webpack`)
- [ ] **Step 5: Commit**
