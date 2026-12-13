# AniDev v2 — Agent Guide

## Stack

- **Runtime**: Bun (primary), Node.js >=22.12.0
- **Framework**: Astro 6 SSR with `@astrojs/vercel` adapter (`output: 'server'`)
- **Database**: Supabase (PostgreSQL) via Drizzle ORM (`pg` dialect)
- **Cache**: Dragonfly (Redis-compatible)
- **Auth**: Better Auth 1.5.5 (email/password, Drizzle Postgres adapter)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite` plugin)
- **Monitoring**: Rustrak (self-hosted, Sentry-SDK compatible; no-ops when DSN unset)
- **Validation/Logging**: Zod 4, Pino (`LOG_LEVEL`)

The self-hosted stack above is the live configuration — the application runs on
PostgreSQL (`DATABASE_URL`), Dragonfly (`REDIS_URL`), and Rustrak (`SENTRY_DSN`).
Rustrak operations live in `.opencode/skills/rustrak/`.

## Setup

1. Copy `.env.example` → `.env` (Windows: `Copy-Item .env.example .env`) and fill every variable required by `src/config/env.ts`.
2. `bun install`
3. `bun run dev` — Astro dev server on `http://127.0.0.1:4321`

Env vars are validated eagerly at import (`src/config/env.ts`); a missing/invalid required var fails fast.

### Local stack (PostgreSQL + Dragonfly + Rustrak + MinIO)

For development you can stand up the self-hosted target stack entirely on your
machine (no external accounts needed):

```bash
docker compose up -d            # PostgreSQL :5432, Dragonfly :6379, Rustrak :8080
docker compose --profile storage up -d --build   # + MinIO :9000 (console :9001)
```

- Local credentials live in `.env.local.example` (copy to `.env.local`) and
  point at those local ports; they are separate from production (`.env.example`).
- Compose reads its required variables (POSTGRES_USER/PASSWORD/DB,
  RUSTRAK_SESSION_SECRET_KEY, RUSTRAK_SUPERUSER, …) from the project `.env`;
  copy `.env.local.example` → `.env` (or export the vars) before
  `docker compose up -d`.
- The `storage` profile additionally needs MINIO_ROOT_USER, MINIO_ROOT_PASSWORD
  and S3_BUCKET, and starts a one-shot `minio-init` job that creates the bucket
  with public-read. The `minio`/`minio-init` services and the `minio_data`
  volume live in **`docker-compose.storage.yml`**, which this file pulls in
  through `include:` — so the same stack also deploys on its own in production
  (see "Production storage" below). MinIO is **built from source**
  (`docker/minio/Dockerfile`) because upstream no longer publishes CE images, so
  the first `--profile storage up` compiles it (a few minutes); later runs reuse
  the image.
- Apply migrations against the local DB with `bun run db:migrate`.
- Dashboard UIs: Rustrak UI is on `http://localhost:3000` (create a project there
  to get a full `SENTRY_DSN`, swap the `1` project id / key in `.env.local`);
  the Rustrak server API itself listens on `http://localhost:8080`; the MinIO
  console is on `http://localhost:9001`.
- Named `postgres_data` / `dragonfly_data` / `rustrak_data` / `minio_data`
  volumes persist across `docker compose down`; add `-v` to wipe them too.

### Production storage (MinIO)

**Decision: self-hosted MinIO is the production object store.** Avatar/banner
uploads go through `@lib/storage`, which talks to any S3-compatible backend, so
`.env.example` documents both routes and nothing is hard-coded to a vendor.
Production runs MinIO on this repo's own VPS rather than Cloudflare R2, because
production _is_ a self-hosted stack (Dokploy + Traefik) and a managed bucket
would add an account, a payment method and a network hop where none exists
today — there is no R2 account to reuse. The cost of that choice: **MinIO
Community Edition is end-of-life upstream** (images stopped being published in
October 2025, repository archived), so the image is built from pinned source
(`docker/minio/Dockerfile`) and both ports stay bound to `127.0.0.1`, keeping
the store and its console unreachable from the internet.

Migrating to R2 later is env-only: `S3_ENDPOINT`, `S3_REGION=auto`,
`S3_FORCE_PATH_STYLE=false`, the credentials and `S3_PUBLIC_URL` — no code.

**1. Deploy the stack** — Dokploy → Compose → add with source `github`
(owner `Sebas200702`, repo `anidev-v2`, branch `master`, compose path
`./docker-compose.storage.yml`) and this environment (Dokploy writes it to a
`.env` next to the compose file):

```bash
COMPOSE_PROFILES=storage  # makes Dokploy's plain `docker compose up -d` start only these services
MINIO_ROOT_USER=...
MINIO_ROOT_PASSWORD=...   # >= 20 chars
S3_BUCKET=anidev-media
```

Keep **`isolatedDeployment` off**: an isolated compose gets its own network and
the app could not resolve `minio`. The first deploy compiles Go for a few
minutes; later ones reuse the cached layers. The one-shot `minio-init` job
creates the bucket with anonymous reads — and since it only bootstraps a
bucket, the app credentials are the root pair unless you extend it with
`mc admin add-user` plus a bucket-scoped policy.

**2. Point the app at it** (`S3_ENDPOINT`/`S3_BUCKET`/`S3_ACCESS_KEY_ID`/
`S3_SECRET_ACCESS_KEY`/`S3_PUBLIC_URL` are all-or-none in `env.ts`):

```bash
S3_ENDPOINT=http://minio:9000        # container DNS on dokploy-network
S3_REGION=us-east-1                  # default is `auto`
S3_BUCKET=anidev-media
S3_ACCESS_KEY_ID=<MINIO_ROOT_USER>
S3_SECRET_ACCESS_KEY=<MINIO_ROOT_PASSWORD>
S3_PUBLIC_URL=https://media.anidev.app/anidev-media
S3_FORCE_PATH_STYLE=true             # default; `false` is for R2
```

`S3_PUBLIC_URL` is loaded by the browser, so it needs a public HTTPS host:
create the DNS record `media.anidev.app` → the VPS (Cloudflare, proxied) and
add a Traefik domain for the storage compose (host `media.anidev.app`, service
`minio`, port `9000`, HTTPS). No CSP edit is required — `policy.ts` adds
`new URL(S3_PUBLIC_URL).origin` to `img-src` at runtime.

## Commands

| Script                     | Purpose                                                                                                                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun install`              | Install dependencies (Bun only — never npm/yarn/npx)                                                                                                                                                            |
| `bun run dev`              | Astro dev server                                                                                                                                                                                                |
| `bun run build`            | Production build (Vercel output)                                                                                                                                                                                |
| `bun run preview`          | Run the built output locally                                                                                                                                                                                    |
| `bun run format`           | Biome formatter (`biome format --write .`; excludes `.astro`; LF line endings)                                                                                                                                  |
| `bun run check`            | Biome lint + format check (exit non-zero on errors)                                                                                                                                                             |
| `bun run check:write`      | Biome lint, applying safe fixes                                                                                                                                                                                 |
| `bun run format:astro`     | Prettier on `.astro` files (Biome doesn't support Astro)                                                                                                                                                        |
| `bun run test`             | Vitest unit suite (`vitest run`; TDD — see Testing below). DB-integration specs auto-skip (no `RUN_DB_TESTS`)                                                                                                   |
| `bun run test:watch`       | Vitest watch mode                                                                                                                                                                                               |
| `bun run test:integration` | Integration specs (`*.integration.test.ts`) against a **real Postgres** (`RUN_DB_TESTS=1`; needs the docker stack + `db:migrate` + `db:seed:e2e`; the storage spec also needs the `storage` profile and `S3_*`) |
| `bun run test:e2e`         | Playwright E2E — builds + boots the Bun artifact, runs `e2e/` against real Postgres + Dragonfly (see Testing below)                                                                                             |
| `bun run test:e2e:ui`      | Playwright interactive UI mode                                                                                                                                                                                  |
| `bun run test:e2e:install` | One-time: install the chromium browser for the `ui` project                                                                                                                                                     |
| `bun run db:seed:e2e`      | Seed the deterministic rows the E2E specs assert against                                                                                                                                                        |
| `bun run check:types`      | Typecheck `.ts` + `.astro` (`astro sync && tsc --noEmit --runExternalCode`; TypeScript 7.1 beta + experimental `@astrojs/ts-content-mapper`)                                                                    |
| `bun run auth:generate`    | Regenerate Better Auth schema (`--config src/lib/auth/server.ts`)                                                                                                                                               |
| `bun run auth:migrate`     | Run Better Auth migrations                                                                                                                                                                                      |
| `bun run db:generate`      | Generate Drizzle migration (requirements)                                                                                                                                                                       |
| `bun run db:migrate`       | Apply Drizzle migrations                                                                                                                                                                                        |
| `bun run astro sync`       | Regenerate `.astro/types.d.ts` (needed after schema changes)                                                                                                                                                    |

All verification scripts exist (`check`, `check:types`, `test`); code quality is `format` + `check` + `check:types` + `test` + `build` (see Verification below). `astro sync` is only needed after schema changes and is not part of the standard gate.

## Development Methodology — ODD (Organic Driven Development) + RDD

This project runs on **Organic Driven Development (ODD)**, the el Gentleman
orchestrator workflow. There is no separate SPECIFY/PLAN ceremony to invoke —
every request enters ODD automatically. The parent session coordinates; real
phase work is delegated to subagents when it pays off.

**The 7 ODD steps (run in order on every request):**

1. **Authorize** — investigation/explanation/review requests stay read-only; a real unresolved change decision gets one clarification, then stop and wait.
2. **Explore** — read the existing code and requirements proportionately before proposing or writing anything.
3. **Resolve uncertainty** — one focused user question per real product decision; at most one scoped read-only assumption challenge.
4. **Classify** — size the task **small** vs **large** by the resume test (could someone finish from the original request + `git diff` alone?). File/test/fix count never decides size.
5. **Track before the first write** — large authorized work only: create `odd/tasks/<feature>.md` + its Engram mirror + the visible `todo` list, all before the first source write.
6. **Implement task by task** — TDD where applicable, one task at a time, commit in reviewable work-unit slices (~400 changed lines) on a feature branch.
7. **Close** — report the verified outcome, every skipped/pending/failed check, and the next step.

**Small tasks** skip all tracking: read what you change, observe RED inline, run
the focused test + suite, report. No feature doc, no `todo`, no per-task commits
unless the user asks.

**Feature document (`odd/tasks/<feature>.md`)** is the spec subagents read, in
this order:

- a 2–3 line header;
- `## Specs` — numbered `S#` quoting the user's exact strings/errors/examples verbatim, never summarized, never adding unrequested requirements;
- `## Tasks` — one line per task (ID, linked `S#`, route, commit);
- `## Log` — `L1` is the user's original request verbatim; later corrections, evidence, and decisions are appended. A requirement change appends its Log entry, rewrites only the affected `S#`, and reopens only its task.

**Source of truth (committed behavior):**

- `docs/specs/` — current committed behavior per capability, as reference documentation (the former `openspec/specs/`, now plain docs — no delta/archive flow).
- The active work's `odd/tasks/<feature>.md` + its `todo` projection — the live plan.
- Code + Vitest/Playwright tests — the executable truth.

**For every feature, agents must:**

1. Read `AGENTS.md` and, if a feature is active, its `odd/tasks/<feature>.md` (through `## Log`) before writing code; then the relevant `docs/specs/`.
2. Follow the feature document's `## Tasks` one at a time, in dependency order.
3. Do **not** invent work outside the tasks; if a task is ambiguous, ask the user.
4. Commit each work-unit slice with a Conventional Commit; record the commit holding each task in the feature document.
5. Run the Verification gate (below) before opening a Pull Request.
6. Never skip phases — no large-feature coding before the feature document exists.

**The Lifecycle (all agents):** every task passes through `READ → EXPLORE → DOUBT → VERIFY → RELEASE` on top of the 7 ODD steps, codified in the `development-lifecycle` skill in `.opencode/skills/`. Key gates:

- **TDD**: logic changes are written test-first with **Vitest** (`bun run test`); a failing test precedes the fix (`test-driven-development` skill).
- **Doubt**: before marking a task done or opening a PR, re-review the change with fresh context against the feature document and this file (`doubt-driven-development` skill).
- **Verify**: `format → check → check:types → test → build` (below).

**RDD (Receipt-Driven Development):** an extra outside review for **high-risk**
changes, gated by the user-owned switch (`gentle-ai review mode status` reads it;
`enable`/`disable` flip it). When enabled, after source-mutating implementation
is complete the orchestrator asks native review to assess the candidate and only
starts a review when the risk tier demands it. **Review evidence is review-only:
it never authorizes delivery** — commit, push, PR, and release always follow
ordinary repository policy regardless of RDD mode. See the
`gentle-ai-rdd-defect-workflow` skill.

**Branching:**

- Default branch is `master`. Never commit directly to `master`.
- Create a focused branch per concern using `type/<slug>` (e.g. `docs/agent-tooling-migration`, `chore/add-ui-ux-skill`). Merge via Pull Request.
- Reference documents: this `AGENTS.md`, the active `odd/tasks/<feature>.md`, and `.cursor/commands/commit-all.md`.

**Pure docs/refactor/tooling changes** (no runtime behavior delta) need no
`## Specs` requirement invented for them — the feature document's header states
the no-behavior-delta nature and the tasks carry the work directly.

## Verification & Code Quality

**Gate before opening a PR (run in order):**

```
bun run format → bun run check → bun run check:types → bun run test → bun run build
```

Rationale:

- `bun run format` — enforce Biome formatting (single quotes, no semicolons, 80 col; LF enforced via `.gitattributes`).
- `bun run check` — Biome lint (recommended rules; import sorting disabled) + format verification.
- `bun run check:types` — TS 7 native typecheck of `.ts` and `.astro` files (`astro sync` first, then `tsc` with the `@astrojs/ts-content-mapper` content mapper registered in `tsconfig.json`); catches wrong barrel exports and `.astro` module resolution. `--runExternalCode` is required because the mapper runs code from `node_modules` during compilation. `astro check` is not used: it does not support TypeScript 7.
- `bun run test` — Vitest (TDD). Logical changes must carry tests.
- `bun run build` — catches type, config resolution, and prerender/SSR failures (env is validated at module import).

The gate above is the code-quality contract. **E2E (`bun run test:e2e`) is the blocking end-to-end layer in CI** (see Testing below); run it locally when changing runtime wiring — routes, middleware, auth, the response wrapper, or DB/cache paths — since those failures only surface against the running server. It needs the docker stack up (`docker compose up -d`) plus a migrate + seed.

**Test pyramid — three layers, each with a home in the flow:**

| Layer           | Command                    | What it proves                                                           | Where it runs              |
| --------------- | -------------------------- | ------------------------------------------------------------------------ | -------------------------- |
| **Unit**        | `bun run test`             | Logic in isolation (deps mocked via `vi.mock`)                           | `gate` job — every push/PR |
| **Integration** | `bun run test:integration` | Repositories against a **real Postgres** (`pg_trgm`, cascades, row caps) | `e2e` job — real stack     |
| **E2E**         | `bun run test:e2e`         | The built server _actually runs_ over HTTP + browser                     | `e2e` job — real stack     |

Pick the lowest layer that proves the behavior: default to unit; reach for integration only for SQL/index/persistence semantics a mock can't express; reserve E2E for cross-layer wiring (middleware, auth cookies, the response wrapper, CSRF). Full local run: `docker compose up -d` → `bun run db:migrate` → `bun run db:seed:e2e` → `bun run test` → `bun run test:integration` → `bun run test:e2e`.

**Unit (Vitest + TDD):** logic is test-first. `vitest.config.ts` maps the `@`-aliases and includes `src/**/__tests__/**/*.test.{ts,tsx}` (no `passWithNoTests`, so Vitest fails when no tests are discovered). Put new tests under `__tests__/` mirroring the layer under test (e.g. `src/domains/<domain>/__tests__/services/`, `src/shared/__tests__/http/`). Follow the `test-driven-development` skill; a failing test precedes the fix. Modules that import `src/config/env.ts` (eager Zod validation) must mock it in tests with `vi.mock('@config/env')` — the runner does not load `.env`.

**Integration (Vitest + real Postgres):** repository specs named `*.integration.test.ts` live beside their unit siblings but are gated by `describe.skipIf(!process.env.RUN_DB_TESTS)`, so the unit `gate` (no DB) auto-skips them and they never need a mock. `bun run test:integration` sets `RUN_DB_TESTS=1` and runs only those files serially (`vitest run integration --no-file-parallelism`, since they share one database) against the live `DATABASE_URL` — so the docker stack must be up and `db:migrate` + `db:seed:e2e` applied first (the anime-search spec asserts against seeded rows like "Cowboy Bebop" / an `Rx - Hentai` row; the search-history spec manages its own throwaway user). Add one only when the value is genuinely in the SQL/index/persistence behavior; otherwise prefer a unit test.

**E2E (Playwright):** a separate layer that proves the app _actually runs_, not just that the logic is correct. Playwright boots the real self-host artifact (Bun standalone, `ASTRO_ADAPTER=bun` → `dist/server/entry.mjs`) against a real Postgres + Dragonfly stack and asserts over HTTP (`api` project) and a browser (`ui` project) — the wiring Vitest skips: middleware, auth cookies, the response wrapper, Astro's CSRF `checkOrigin`, real DB/cache effects. Layout: `e2e/{api,ui,fixtures}`, config in `playwright.config.ts` (dedicated port `4331`; `webServer` builds+serves locally and readiness-gates on `/api/health/readiness`; `e2e/global-setup.ts` serially warms the server to avoid cold-start races). `REDIS_URL` is pinned to `localhost:6379` (the `.env` `dragonfly` hostname is Docker-network only). Run locally: `docker compose up -d` → `bun run db:migrate` → `bun run db:seed:e2e` → `bun run test:e2e:install` (once) → `bun run test:e2e`. **Scope guard:** E2E covers critical paths and cross-layer wiring, not exhaustive inputs — prefer a Vitest unit test unless the value is specifically the _integration of running parts_. Keep this layer lean. See `e2e/README.md`.

**CI/CD:** Two workflows. `.github/workflows/ci.yml` runs two blocking jobs on PRs and pushes to `master`: `gate` (code quality — `check`, `check:types`, `test`, `test:coverage`, `build`; see Verification gate for the local sequence) and `e2e` (real-stack layers against Postgres + Dragonfly service containers — migrates, builds the Bun artifact, seeds, then runs `test:integration` followed by `test:e2e`, uploading the HTML report). Both must pass to merge. CI does not run `format` or `astro sync` directly, so `bun run format` must be run locally before pushing to keep CI green. `.github/workflows/deploy.yml` is CD-only — builds the Docker image and pushes it to Docker Hub on pushes to `master`. Secrets: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`. Vercel adapter handles the serverless build.

**Skills:** Prefer the installed skills for domain tasks — `development-lifecycle` (the universal workflow), `better-auth-best-practices` (auth), `context7`/`find-docs` (library docs), `code-review` (two-axis diff review), `astro` (Astro framework), `impeccable` (UI craft), `frontend` / `presentational-container` (UI architecture), `tailwind-css-patterns` (Tailwind styling), `web-quality-audit` / `webapp-testing` (UI verification), `jsdoc-typescript-docs` (code documentation), `test-driven-development`, `doubt-driven-development`. Load them via the `skill` tool.

## Architecture (Domain-Driven + Presentational-Container)

### Layered structure

```
src/config/     → env validation (Zod, eager at import), site config, public routes
src/lib/        → infrastructure: auth, db, cache, monitoring
src/domains/    → business slices: anime/ auth/ manga/ media/ music/ party/ people/ producer/ search/ seo/ streaming/ user/
src/pages/      → Astro pages + API routes (file-based routing)
src/middleware/  → session middleware (auth-middleware.ts, registered in astro.config.mjs)
src/shared/     → cross-cutting: http/ errors/ schemas/ layouts/ components/ utils/
```

### Domain vertical slice

Each domain has: `cache/ components/ errors/ mappers/ repositories/ schemas/ services/ types/` (optional: `middleware/`, `policies/`, `utils/`, `config.ts`). Goals:

- `anime` — anime data APIs, mapping from MAL
- `music` — music data APIs
- `media` — image proxy/optimization (`sharp`) + Redis cache
- `auth` — Better Auth plumbing, login/register/session
- `user` — user resources, policies
- `manga`, `people`, `producer`, `search`, `seo`, `streaming` — catalog, taxonomy, search, sitemaps and the stream/provider pipeline
- `party` — AniParty synchronized rooms: room/member persistence, live playback + queue state in Dragonfly, command sequencer, SSE (spec in `docs/specs/party/`)

Strict barrel exports at every level.

### Module unit folders (co-location)

Inside each **logic** layer (`cache/ mappers/ repositories/ services/ policies/ middleware/`)
every element lives in its **own folder** with its logic + type/helper companions
co-located behind a barrel — never as loose `*-types.ts` siblings next to the logic:

```
mappers/anime-card/
├── index.ts     → unit barrel (export * from leaves)
├── mapper.ts    → logic, kind-named (mapper|repository|service|cache|policy|middleware|util)
├── types.ts     → element-specific types (was anime-card-mapper-types.ts)
└── helpers.ts   → optional
```

- Folder name = the element (`anime-card`, `anime-list`); the file inside is the
  generic kind (`mapper.ts`, `repository.ts`, …). A cohesive multi-file subsystem is
  **one** unit folder (e.g. `cache/media-cache/` = `cache.ts` + `keys.ts` +
  `serialization.ts` + `store.ts` + their `*.types.ts`).
- Layer barrels (`@anime/mappers`) re-export from the unit folders, so deep import
  paths are `@anime/mappers/<unit>` (the unit barrel), not `@anime/mappers/<unit>-mapper`.
- Create a folder / `types.ts` / `helpers.ts` only when the element actually needs it —
  no artificial scaffolding, no empty barrels-for-symmetry.
- Pure-type layers (`types/`), single-file `schemas/`, and `errors/` stay flat; the
  cross-cutting `*DB` row types remain shared in the domain `types/` barrel.
- A type file exists because _these types belong to this module_, not because _it is a type_.

**UI layers (`components/ hooks/ stores/`)** follow the same rule, with two nuances:

- A component is **already** a unit folder — `Name/Name.astro` + `index.ts` barrel.
  UI keeps the **named** file (`AnimeDetails.astro`), not a generic `component.astro`.
  Its `Props`/`interface`, subcomponents, local fixture, and any component-only
  hook/store live **inside that folder**.
- A hook / store / type used by **one** component belongs **inside that component's
  folder** (maximum co-location) — not in a shared `hooks/`/`stores/`. Only
  cross-component state goes in `domains/<d>/hooks|stores/` (or `@hooks`/`@stores`
  app-wide), and there it is a unit folder when it has companions. Hooks are
  `use`+PascalCase, stores `use[Name]Store`.
- `hooks/`/`stores/` do not exist yet: create them (as unit folders) with the first
  real hook/store — never pre-create empty directories.

### Data flow

```
DB schema (lib/db/schemas/) → Repository → Mapper → Service → Page/API route
```

### Presentational-Container pattern

- **Containers** = Astro page routes (`src/pages/`): fetch data from services, handle errors/redirects, pass data down
- **Presentational** = Astro SFCs in `src/domains/*/components/`: receive props only, render markup, zero data-fetching
- **Rule**: _"Data is supplied by domain services in page routes, not fetched inside components"_
- Each component lives in its own directory: `Name/Name.astro` + `index.ts` barrel

### Frontend & UI — estilos, render, composición

Reglas que gobiernan todo trabajo en el frontend, además de las anteriores. El
flujo completo está en la skill `frontend`; aquí están las reglas vinculantes:

- **Renderizado — "zero-JS + Islands on demand".** Todo componente es un SFC
  `.astro` renderizado en SSR. Zero JS de cliente por defecto; React
  islands (`@astrojs/react` + React 19, `client:load`/`client:visible`) solo
  cuando la interacción lo exige (un player, un toggle, una votación). Si un
  formulario puede resolverlo, usa `<form>` + API route antes que una island.
- **View Transitions** ya está habilitado en `base-layout.astro`
  (`<ClientRouter />`) — úsalo para transiciones de página, no reescribas el
  swap a mano.
- **Hooks**: los hooks React solo existen dentro de islands (client). Ruta
  reservada: `src/shared/hooks/` (alias `@hooks`) y por dominio bajo
  `src/domains/*/hooks/`. Nombre `use`+PascalCase (`useAuth`). Estado global
  vía Zustand con `use[Nombre]Store` (alias `@stores` → `src/shared/stores/`;
  directorios de reserva aún, crearlos con la primera feature que los use).
- **Estilos**: Tailwind v4, sin `<style>` inline en componentes; `@apply` solo
  está permitido para utility classes globales compartidas en
  `src/styles/global.css` y las hojas que importa (`src/styles/*.css`),
  mientras que los estilos de componentes componen
  utilities directamente y evitan `@apply`. Color solo desde tokens `@theme`
  (`brand`/`neutral`), nunca hex en crudo. La propuesta es diseño solo-dark
  (`color-scheme: dark`).
- **Imágenes**: componente compartido `Picture` (LQIP blur-up) con
  `aspect-*` y tamaños explícitos en banners. Preload del LCP.
- **Accesibilidad**: HTML semántico, ARIA cuando el elemento no es semántico,
  focus-visible, contraste ≥ 4.5:1, `prefers-reduced-motion`.
- **UI/UX craft**: carga la skill `frontend` y `impeccable` para decisiones de
  diseño, layout, tipografía y motion. Design tokens en `global.css` son la
  única fuente de color/tipografía.

### Living documentation — component showcase (`/showcase`)

Cada componente presentacional es **visible y manipulable**, no solo documentado
con JSDoc. `/showcase` es un _props playground_: `?component=<slug>` renderiza un
componente aislado junto a un control por cada prop declarada, y **el estado de
los props vive en la URL** — cada combinación es un link compartible y el botón
"atrás" es undo.

- **Registrar es el único paso.** Cada dueño declara sus entradas
  (`src/shared/components/showcase/entries*.ts`,
  `src/domains/<d>/showcase/entries.ts`) y la page route las compone. No se edita
  la ruta para agregar un componente. `src/shared/` no puede importar de
  `src/domains/`: por eso el registro está partido por dueño.
- **Controles declarados, no inferidos** (un `interface Props` no existe en
  runtime): `text` / `number` / `color` / `boolean` / `select` / `json`. El
  nombre puede ser un dot path (`anime.status`) porque los componentes reciben un
  solo prop objeto.
- **Datos reales primero.** Los props base salen del mismo service que usaría una
  página de producción (`?id=` elige el registro); los `fixtures/` por dominio
  son el **fallback** cuando el service no devuelve nada o una dependencia está
  caída. Los valores de los controles se aplican **encima**, así se puede forzar
  un estado que ningún registro tiene. El panel dice si la base es `live` o
  `fixture`.
- **El fetch lo hace la page route, nunca el componente** — el showcase es la
  implementación de referencia de un contenedor.
- **Sin framework en el cliente**: los controles son un `<form method="get">` que
  funciona con JS deshabilitado; un script plano (patrón de
  `anime-carousel/script.ts`) hace debounce y navega vía
  `astro:transitions/client`.
- Cada componente presentacional recibe su entrada (controles + presets) en el
  mismo task que lo crea. Los componentes que el shell ya renderiza
  (header/footer/toolbar) se declaran `renderedByShell` — una segunda instancia
  duplicaría un landmark del documento.
- La ruta es pública (revisable desde un deploy preview) y `noindex`.
- JSDoc: `@module` por archivo, `@remarks`/`@see`/`@example` en miembros
  públicos, e `interface Props` tipada que auto-documenta la API.

### Max file size

**≤150 lines per file.** When touching a file near/over that limit, refactor by responsibility. Do not rely on an exact count of offenders — it changes.

## Path Aliases (tsconfig + Vite)

`@`, `@styles`, `@anime`, `@auth`, `@media`, `@music`, `@party`, `@search`, `@producer`, `@seo`, `@people`, `@user`, `@shared`, `@lib`, `@config`, `@middleware`, `@layouts`, `@http`, `@components`, `@hooks`, `@stores`, `@utils`, `@db` — all map to `src/` subdirectories (confirmed in `tsconfig.json`, `astro.config.mjs`, and `vitest.config.ts`). Use these instead of relative imports. Each domain has its own alias (`@anime`, `@auth`, `@manga`, `@media`, `@music`, `@party`, `@people`, `@producer`, `@search`, `@seo`, `@user` → `src/domains/*`); the old generic `@domains/*` is removed and blocked by Biome's `noRestrictedImports` (along with `@/shared/*`, `@/domains/*`, `@/lib/*`). `@hooks` (`src/shared/hooks/`) and `@stores` (`src/shared/stores/`) are reserved for client-side React hooks and Zustand stores — the directories do not exist yet; create them with the first feature that needs them.

## API Route Patterns

Two composition styles:

1. `withZodValidation(schema)(handler)` — validates `{ params, query, body }` as single Zod object, returns 400 on failure
2. Error handling: `withErrorHandling(handler)` (try/catch wrapper) OR manual try/catch + `mapErrorToHttp(error)`

`withZodValidation` reads JSON only (1 MiB cap). File uploads skip it: profile image routes (`PUT /api/user/:userId/avatar|banner`, `multipart/form-data`) call `readImageUpload(request)` from `@user/utils/image-upload` inside `withErrorHandling`, after the session/owner/storage checks, so rejected callers never make the server buffer the body (5 MiB cap, `413 REQUEST_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`). Uploads are rate-limited separately (`rl:upload:<ip>`, 10/min), and so is the list import (`POST /api/user/lists/import`, `rl:import:<ip>`, 5/min). `/api/party-rooms/**` shares one bucket (`rl:party:<ip>`, 300/min; `PARTY_PATH` in `@middleware/rate-limit`). `/media` has two buckets: the middleware applies a loose `rl:media-hit:<ip>` ceiling (3000/min) to every request, and the route charges the strict `rl:media:<ip>` budget (300/min) only on cache misses, streamed media and `400`s (`chargeMediaMiss` / `withMediaMissBudget` in `@middleware/rate-limit`). Uploaded objects live in `@lib/storage` under server-generated keys and are served from `S3_PUBLIC_URL`, not `/media`.

**Public edge cache:** user-independent `GET` routes are wrapped with `withPublicCache(profile)` from `@http/public-cache` (outermost, around `withZodValidation`), which sets `Cache-Control: public, max-age, s-maxage, stale-while-revalidate` so Cloudflare (cookie-less requests only) can cache them. Profiles in `PUBLIC_CACHE_PROFILES`: `SHORT` (60/300/3600 — lists, search, carousel, trending) and `LONG` (300/3600/86400 — per-id details); the edge TTL must not exceed the route's Dragonfly TTL. Only a fresh `200` is public: stale serves (`x-stale: true`), responses setting cookies and non-200s get `no-store` (a non-200 keeps a `Cache-Control` the route set). Use it **only** for routes whose body never depends on `locals.user`/cookies/headers and whose anonymous requests have no side effect a cache hit would skip; never on `/api/stream`, `/api/auth`, `/api/user`, `/api/party-rooms`, `/api/search-history`, `/api/health`, signed/lazy-resolved routes (manga chapters/pages/image, music `sources`/`preview`/`lyrics`) or any non-`GET`.

Response envelope: `{ data, status, error?, code?, meta? }`. Error codes in `src/shared/errors/codes.ts`. HTTP mapping in `src/shared/errors/map-error-to-http.ts`. `InfraError` maps to 503 with a `Retry-After` header and the original `code` preserved (e.g. `DB_ERROR`); stale-serve responses surface `meta.stale === true` as an `x-stale: true` header via `jsonResponse`. Dependencies are probed per-component by `GET /api/health/readiness` (200 when all up, 503 under the `/api/health` public prefix).

## Monitoring & Error Capture (Rustrak / Sentry SDK)

- **Server capture is total**: `mapErrorToHttp` reports **every** handled application error to the backend before building the response — `ValidationError`, `AuthError`, `DomainError`, `InfraError`, and unknown throwables. Severity follows the HTTP class via `captureError` (`@shared/errors/capture-error`): client-caused 4xx are captured at `warning` (groupable and excludable from alerts), server 5xx at `error`. `captureException` never throws and Rustrak no-ops when `SENTRY_DSN` is unset.
- **Browser capture**: `sentryAstro` runs with `enabled: { server: true, client: true }`. The client SDK (`sentry.client.config.ts`, auto-injected on every page by `@sentry/astro`) reports `window.onerror` / `unhandledrejection` when `PUBLIC_SENTRY_DSN` is set, and no-ops otherwise (zero client capture without it). `tracesSampleRate: 0` — errors only, no browser tracing/replay. React islands can additionally use `wrapReactComponentWithSentry` per-component.
- **Route error logs reach the app logger**: `withErrorHandling` logs caught errors via `@utils/logger-util` (pino → Sentry log bridge), never Better Auth's logger.
- **Malformed media paths are client errors**: `GET /media` returns `400 INVALID_IMAGE_PATH` (not a 503 infra error) for unparseable or oversized paths — guarded in `src/pages/media/[...path].ts` before the optimize/fetch pipeline so `optimizeMedia` never receives `null`.
- **Validation hand-off avoids proxy warnings**: `withZodValidation` attaches `validated` via `Object.defineProperty` instead of spreading `context`, so Astro's `session`/`csp` accessors are never evaluated per request (no config warnings, no leaks).
- **Noise policy**: 4xx capture at `warning` — Rustrak `new_issue`/`regression` alerts should target `error` only (`INFRA_*`, `UNKNOWN_ERROR`) to avoid bot/scraper 400s. For full browser coverage set `PUBLIC_SENTRY_DSN` mirroring `SENTRY_DSN`, and make sure the page CSP `connect-src` allows the Rustrak host.

## Auth & Middleware

- **Public routes** (prefix-matched): `/`, `/api/auth/login`, `/api/auth/register`, `/api/auth/sign-in/google`, `/api/auth/callback/google`, `/api/anime`, `/api/manga`, `/api/music`, `/api/search`, `/api/producers`, `/api/characters`, `/api/people`, `/api/playlists`, `/api/stream`, `/api/health`, `/media`, `/showcase`, `/design-system`, `/sitemap.xml`, `/sitemaps`, `/robots.txt`
- Middleware populates `locals.user` / `locals.session` via `resolveAuthActor()` (swallows errors, returns null)
- For strict auth in API routes: `sessionService.getSession()` throws typed errors

## Environment (matches `src/config/env.ts`)

Validated eagerly at import via Zod in `src/config/env.ts` — missing required vars = immediate crash.

- **Required**: `DATABASE_URL`, `REDIS_URL`, `APP_BASE_URL`, `BETTER_AUTH_SECRET` (≥32 chars)
- **Optional**: `STREAM_SIGNING_SECRET` (HMAC for signed `/api/stream` URLs; unset → `404 STREAM_NOT_CONFIGURED`), `MIRURO_SEAL_KEY`, `PROVIDER_SERVICE_URL` + `PROVIDER_SERVICE_SECRET` + `PROVIDER_SERVICE_TIMEOUT_MS` (on-demand episode source resolver; unset disables lazy refresh), `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` (both or neither; enable Google sign-in, redirect URI `${APP_BASE_URL}/api/auth/callback/google`; without them the Google routes answer `404 PROVIDER_NOT_CONFIGURED`), `S3_ENDPOINT` + `S3_BUCKET` + `S3_ACCESS_KEY_ID` + `S3_SECRET_ACCESS_KEY` + `S3_PUBLIC_URL` (all or none; S3-compatible storage for profile avatar/banner uploads — Cloudflare R2 or self-hosted MinIO, see `.env.example`; `S3_REGION` defaults to `auto`, `S3_FORCE_PATH_STYLE` to `true` (set `false` for R2); without them the upload routes answer `404 STORAGE_NOT_CONFIGURED` and `S3_PUBLIC_URL`'s origin is not added to the CSP `img-src`), `MAL_CLIENT_ID` (MyAnimeList API client id for list import; without it `POST /api/user/lists/import` with `provider: 'mal'` answers `404 PROVIDER_NOT_CONFIGURED`; AniList needs no credential), `SENTRY_DSN` (monitoring no-ops when absent), `PUBLIC_SENTRY_DSN` (client-exposed mirror of `SENTRY_DSN` for browser error capture; no-op when unset, not validated by `env.ts` — read via `import.meta.env` in `sentry.client.config.ts`), `LOG_LEVEL` (trace|debug|info|warn|error|fatal), `NODE_ENV` (defaults to `development`)
- **Note**: `BETTER_AUTH_URL` is NOT a separate variable — the base URL is `APP_BASE_URL`.

## Skills & Key Guidelines

| Skill                           | Key rules for this repo                                                                                                                                                                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Clean Code**                  | Small functions (≤1 screen), single responsibility, meaningful names, no side effects, no boolean params in signatures                                                                                                                                                                                       |
| **Composition Patterns**        | Avoid boolean prop proliferation → compound components; prefer `children` over render props                                                                                                                                                                                                                  |
| **React Best Practices**        | No barrel imports from large modules; `Promise.all()` for parallel fetches; Suspense boundaries; hoist static I/O; minimize serialization; `React.cache()` for data                                                                                                                                          |
| **Zod**                         | `safeParse()` for user input; `z.infer` for type inference; `z.unknown()` not `z.any()`; validate at boundary; `strict()` for incoming data                                                                                                                                                                  |
| **Drizzle ORM**                 | Schema-first with `$inferSelect`/`$inferInsert`; drizzle-kit for migrations; relations for joins                                                                                                                                                                                                             |
| **Better Auth**                 | Config: `src/lib/auth/server.ts` (no browser `authClient`: auth flows are plain forms + API routes); email/password + optional Google (no implicit account linking — email is unverified; link only from a session via `/api/auth/link/google`). No Better Auth catch-all route: expose endpoints one by one |
| **tailwind-css-patterns**       | Mobile-first; component styles compose utilities directly; `@apply` is reserved for shared global utility classes in `src/styles/global.css` and the stylesheets it imports (`src/styles/*.css`); extract repeating patterns as components; CSS variables for themes                                         |
| **TypeScript**                  | `z.infer` over manual types; branded types for IDs; discriminated unions for states; `unknown` over `any`                                                                                                                                                                                                    |
| **JSDoc**                       | Follow the installed `jsdoc-typescript-docs` skill and the existing style (`@module`, `@remarks`, `@see`, `@example`, `@throws`) — codebase is heavily documented; keep it single-quote/no-semicolon                                                                                                         |
| **Frontend Design**             | Avoid generic AI aesthetics (no Inter/Roboto, no purple gradients); distinctive typography, asymmetric layouts, CSS variables                                                                                                                                                                                |
| **Accessibility**               | Semantic HTML, ARIA labels, focus management, skip links, color contrast ≥4.5:1, prefers-reduced-motion                                                                                                                                                                                                      |
| **SEO**                         | Structured JSON-LD, OG tags in `base-layout.astro`, canonical URLs, meta descriptions                                                                                                                                                                                                                        |
| **Core Web Vitals**             | Preload LCP image; `aspect-ratio` for CLS; no tasks >50ms for INP; `font-display: optional`                                                                                                                                                                                                                  |
| **astro**                       | `astro:middleware` for session; `src/pages/` file-based routing; adapter configures output target                                                                                                                                                                                                            |
| **Frontend flow**               | Load the repo skill `frontend` (rendering, composition, styling, living docs) and `presentational-container` (separation of concerns) before any UI task; see "Frontend & UI" above                                                                                                                          |
| **UI/UX craft (impeccable)**    | Load `impeccable` for design/layout/motion decisions; global tokens in `global.css` are the only source of color/typography                                                                                                                                                                                  |
| **Web quality (audit/testing)** | `web-quality-audit` for perf/a11y/SEO on new pages; `webapp-testing` (Playwright) to verify UI against a browser                                                                                                                                                                                             |
| **Component showcase**          | Every presentational component needs an entry on `/showcase` — controls per prop, presets, `load` from the real domain service, `fixtures/` as fallback — plus JSDoc; see "Living documentation" above                                                                                                       |

When a task references a library/framework, fetch its current docs first via `context7` or `find-docs` — do not rely on memory for API details.

## Code Style & Naming

Formatting is enforced by **Biome** (`bun run format`) and lint by **Biome** (`bun run check`). Prettier is kept only for `.astro` files (`bun run format:astro`). Ink any new code to match the existing style below — do not reformat files that already comply.

### Variables

- Full names, no abbreviations except where context makes the trick obvious:

  ```ts
  const selectedAnime
  const workspacePermissions
  for (const user of users)
  ```
- Booleans use a prefix: `isLoading`, `isAuthenticated`, `hasPermission`, `canEdit`, `shouldRedirect`

### Functions

- Verb first: `getWorkspace()`, `createSubmission()`, `updateParticipant()`, `validatePermissions()`

### Constants

- Real global constants → `UPPER_SNAKE_CASE`: `DEFAULT_PAGE_SIZE`, `MAX_RETRIES`
- Everything else → `camelCase`
- **Define constants in a dedicated module, then import them** — a domain/unit
  `constants.ts` (or `config.ts` for config objects). Never inline constant
  definitions in logic files (repositories, services, mappers, routes). Examples:
  `@anime/constants` (`ADULT_RATINGS`, `RELEVANCE_RANK_ALIAS`, `animeSortFields`),
  `@search/constants` (`SEARCH_HISTORY_PER_USER_CAP`), `@lib/cache/config`,
  `@shared/errors/codes`.

### Naming by element

| Element                         | Style                            |
| ------------------------------- | -------------------------------- |
| Variables / functions           | `camelCase`                      |
| Components / types / interfaces | `PascalCase` (no `I` prefix)     |
| Global constants                | `UPPER_SNAKE_CASE`               |
| Files / folders                 | `kebab-case`                     |
| React hooks                     | `use` + `PascalCase` (`useAuth`) |
| Zustand stores                  | `use[Nombre]Store`               |

### Nullability

Explicit, never assumed: `if (!workspace)`, `if (participant == null)`. In repositories the pattern is to return `undefined`, never `null`.

### Conditionals — early return

```ts
if (!user) return
if (!workspace) throw errorFactory.notFound()
```
Over nesting ifs.

### Destructuring & strings

- Prefer destructuring over repeated access: `const { id, email, role } = user`
- Use template strings, not concatenation: `` `${workspaceId}/${participantId}` ``

### Comments

Few. When present they explain the **why**, not the **what**. Follow the JSDoc conventions in the skills table.

### Error handling

Never `throw new Error(...)` generic, never `console.log(error)` as handling. Use `AppError` subclasses / the domain error factories and `mapErrorToHttp` (see API Route Patterns); repositories use `try/catch` + the error factory obligatorily. See `src/shared/errors/`.

## Formatting/Lint Config

- **Biome** (`biome.json`): semi:false, **single quotes**, trailing commas `es5`, 80 col, 2-space indent, LF enforced via `.gitattributes`. Lint = recommended preset (import sorting disabled; `noSvgWithoutTitle`, `noImplicitAnyLet` relaxed). Config is authoritative — edit `biome.json`, do not reformat to tabs/double quotes.
- **Prettier** (`.prettierignore` + `prettier.config.cjs`): only for `.astro` files; keep `prettier-plugin-astro`, `prettier-plugin-tailwindcss`.

## Important Constraints

- Better Auth CLI commands are preconfigured with correct path: `--config src/lib/auth/server.ts` — do not change it
- Cache TTL values in **seconds** (`CacheTtl` enum in `src/lib/cache/config.ts`)
- React is used only for islands that need it (e.g. the player `.tsx` components under `src/domains/player/components/`); every other component stays an `.astro` SFC
- **Migrations are local-only for agents** — `bun run db:migrate` / `db:generate` target the local dev database (`drizzle.config.ts` reads `.env`). Never run migrations against, connect to, or point DB tooling at a production/remote database. Production schema changes are performed manually by the maintainer, outside this repo — there is no production migration command here, and agents must not create one.
- Auth middleware uses cookie markers (`session_token=`, `session_data=`) — do not rename without updating middleware
- Sentry no-ops when `SENTRY_DSN` is absent — safe to call `init*` unconditionally
- Don't add scripts to `package.json` that don't exist

## Releases & Versioning

**Scheme:** SemVer computed automatically from Conventional Commits on every merge to `master`. **Git tags (`vX.Y.Z`) and GitHub Releases are the source of truth** for the version; `package.json` `version` and `CHANGELOG.md` are kept in sync with them by a `chore(release): vX.Y.Z` bot commit that CI pushes to `master` after each release.

- `fix(scope):` / `perf(scope):` / `revert:` → **patch** (`X.Y.Z` → `X.Y.(Z+1)`)
- `feat(scope):` → **minor** (`X.Y.Z` → `X.(Y+1).0`)
- `BREAKING CHANGE:` footer / `!` on the type → **major**
- Only `chore`/`docs`/`test`/`ci`/`refactor`/… since the last tag → **no release** (the image still deploys as `:latest`).
- `[skip-release]` or `[no-release]` in a commit message excludes that commit from the bump.

**Release flow (automatic — `.github/workflows/deploy.yml`):**

1. Merge the PR to `master` (protected — PR required). Use Conventional Commits (or a conventional squash title): they decide the bump.
2. `build-and-push` always builds the Docker image once and pushes `:latest` + `:<sha>`. It does not depend on the release, so a release failure never blocks a deploy, and it is serialized (`build-master`, non-cancelling) so `:latest` only moves forward.
3. `release` (after the build, serialized with `concurrency: release-master`) computes the next `vX.Y.Z` from the commits since the last tag (`mathieudutour/github-tag-action`, pinned by SHA, `dry_run`). No releasable commit → it stops there.
4. It creates the tag on the built commit together with the GitHub Release, then retags the already-pushed `:<sha>` image as `:vX.Y.Z` (no rebuild).
5. It inserts the release notes into `CHANGELOG.md`, sets `package.json` `version`, and pushes `chore(release): vX.Y.Z [skip ci]` to `master` as `github-actions[bot]`. The push uses the **`RELEASE_DEPLOY_KEY` deploy key**, loaded only in that final step (write access, stored as an Actions secret): deploy keys are the only bypass actor of the `master` ruleset, because a personal repository cannot list the GitHub Actions app there. `[skip ci]` keeps it from triggering a rebuild, and `chore` never bumps. Rotate it by replacing the deploy key and the secret together.
6. Every step is idempotent: "Re-run failed jobs" reuses the tag already on the commit and finishes a half-done release.

Do **not** create version tags, bump `package.json`, edit `CHANGELOG.md` releases, or write `chore(release):` commits by hand. `release.yml` remains only as the fallback path for a tag pushed manually by a maintainer (a tag created with `GITHUB_TOKEN` never triggers it).

## Commit Convention

Conventional Commits with scopes: `type(scope): summary` (e.g., `fix(auth): Handle expired token`). See `.changeset/commit-all.md`.
