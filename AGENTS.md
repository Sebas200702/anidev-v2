# AniDev v2 — Agent Guide

## Stack

- **Runtime**: Bun only, latest stable, pinned in `.bun-version` (also
  `packageManager` and every `oven/bun` image; Renovate bumps them together).
  `bunfig.toml` (`[run] bun = true`) runs lint, format, types, tests and build
  on Bun too, never on Node
- **Framework**: Astro 7 SSR (`output: 'server'`) served by `Bun.serve` (`server/astro-entry.ts` is the adapter entrypoint; `@astrojs/node` only supplies the build wiring)
- **Database**: PostgreSQL via Drizzle ORM (`pg` dialect)
- **Cache**: Dragonfly (Redis-compatible)
- **Auth**: Better Auth 1.7 (email/password, Drizzle Postgres adapter)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite` plugin)
- **Monitoring**: Rustrak (self-hosted, Sentry-SDK compatible; no-ops when DSN unset)
- **Validation/Logging**: Zod 4, Pino (`LOG_LEVEL`)

The self-hosted stack above is the live configuration — the application runs on
PostgreSQL (`DATABASE_URL`), Dragonfly (`REDIS_URL`), and Rustrak (`SENTRY_DSN`).
Rustrak operations live in `.opencode/skills/rustrak/`.

**News writing (`@ai`):** `@ai` `writeNewsArticle(input)` drafts a news article (es/en) from checked facts, with outside text sent as data blocks. `checkNewsDraft(input, draft)` lists unsupported numbers, dates, quotes, names and filler for the reviewer. No warnings does not mean the draft is true. The composer (`@news/services/composer`: `composeStory`, `recomposeStory`, `composePending`) stores one English `draft` per story, from a plain template when no model answers, and never touches a published, discarded or person-edited article. A new draft publishes itself only with `NEWS_AUTO_PUBLISH=true` and no doubt (`@news/utils/news-doubts`; two readers of different families must support every sentence, `checkNewsArticle`; 10 a day). The system never discards or rewrites a stored article, in either mode: what does not publish waits in the review queue with its reason (`docs/specs/news-review.md`). Every change of an article is one row of the append-only `news_article_event`, written in the same transaction (no code updates or deletes it); publishing over blocking alerts needs the digest of those alerts; run it by hand with `bun scripts/news/compose.ts [--dry] [--limit n]`.

**Server-Timing:** every response carries `Server-Timing: db;dur=…;desc="N queries", cache;dur=…;desc="N ops", app;dur=…` (DevTools → Network → Timing). `db`/`cache` are accumulated per request with `AsyncLocalStorage` (`@lib/observability/request-timing`) by instrumenting the shared `pg` pool and ioredis `sendCommand` once at client creation; they are omitted when zero and are no-ops outside a request. `app` runs from middleware entry until the `Response` is returned (streamed HTML afterwards is not counted). `db`/`cache` are sums of operation durations (can exceed wall time with parallel queries); DB/cache calls in components streamed after the response returns are not captured. The header is not emitted under `/api/auth/` and `/api/user/` (counts could leak whether an email exists) nor when `Cache-Control` contains `public` (an edge cache would replay MISS timings). A route-set `Server-Timing` header is appended to, not replaced.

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

### Email

`@lib/email` sends through SMTP (`SMTP_URL` + `EMAIL_FROM`, both or none);
without them the email verification step of the onboarding is skipped. System
emails are built with `renderEmail` from `@lib/email/template`. Locally,
`docker compose --profile mail up -d` starts Mailpit: SMTP on `:1025`, inbox on
`http://localhost:8025`.

### News editors and Cloudflare purge

`NEWS_EDITOR_IDS` is an optional comma-separated list of account ids allowed to
review and publish news; empty means nobody, and anonymous accounts never count
(`@news/policies/editor`). Editors open `/news/review` by URL; no cached page
links to it. Every review page and `/api/news/review/**` route answers anybody
else with the site's 404 before reading the body or a draft, is `no-store` and
`noindex`, and is excluded from the public HTML cache.

With both `CLOUDFLARE_ZONE_ID` and `CLOUDFLARE_PURGE_TOKEN` (a token with only
Cache Purge on the zone), publishing, saving a published article or
unpublishing purges exactly the article, `/news`, its tabs and `/` by URL
(`@lib/cloudflare/purge`), never everything. A failed or unconfigured purge
keeps the save and tells the editor the change may take 15 minutes.

`NEWS_AUTO_PUBLISH` publishes drafts without any doubt only when exactly
`true`; anything else leaves every article for a person. The system discards
nothing in either mode, and an article about a death, health or crime always
waits for a person.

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

### Crowd scene verifier container

`docker/scene-verifier/` builds a long-lived worker (bun + ffmpeg) that drains the crowd scene contribution queue (`scripts/scene-index/crowd-verify.ts`); the app image ships neither scripts nor ffmpeg. Run it next to the app on `dokploy-network` with `SCENE_APP_URL` pointing at the app service. Env vars and commands: `docker/scene-verifier/README.md`.

### News composer container

`docker/news-composer/` builds a long-lived worker that writes news drafts on a schedule (`scripts/news/worker.ts`); the feeds are read by the external scraper. Run it next to the app on `dokploy-network`. Env vars and commands: `docker/news-composer/README.md`.

### Optimized image cache volume

`/media` keeps optimized images on disk (`@media/cache/media-cache`). The image
sets `MEDIA_CACHE_DIR=/var/cache/anidev-media` (created and owned by `astro` in
the `Dockerfile`), so the cache survives deploys only if the Dokploy app has a
**Volume Mount** named `anidev-media-cache` at `/var/cache/anidev-media`. An
empty named volume is seeded with the image directory's ownership, which keeps
it writable by the non-root user. Set `MEDIA_CACHE_DIR` / `MEDIA_CACHE_BUDGET_MB`
(MiB, default 512) in the app environment to override the path or the budget.

Optimized pictures are positional URLs, so they are not `immutable`
(`max-age=3600, s-maxage=21600, stale-while-revalidate=604800`). The disk key
and strong `ETag` carry a hash of the stored `src` rows
(`@media/services/asset-signature`, cached 5 min), so a corrected picture shows
by itself; a matching `If-None-Match` gets a `304` before any origin work.
The route also accepts `r=` (`@utils/media-revision`; an unknown value is
cached for 5 min only) and `v=<tag of src>` (`@media/utils/picture-tag`): a
tagged URL is served from wherever that picture now sits and kept for a year,
and a `v` no stored picture has, or one on a picked logo or backdrop slot, is
redirected to the same URL without it. `buildMediaUrl` stamps `r=` (bump it to
make every cached copy unreachable at once), hand-written `/media` literals use
`withMediaRevision`, and lists built from picture rows emit `v`, except for the
picked logo and backdrop slots. A rollback to a build without this needs a bump
of `r` (`docs/runbooks/release-rollback.md`).
Positional URLs also carry `e=<revision of the entity's pictures>`
(`@utils/entity-revision`). Database triggers on the eight picture tables and
`manga_volume_info` append to `media_revision` an entry for every entity whose
pictures were written (any writer, `TRUNCATE` included;
`session_replication_role = replica` skips them). An entity's revision is
`max(revision) + sum(weight)`, kept by `media_revision_compact()`; entities
without an entry share the `*` baseline. Each process reads it once and then
about once a minute (`@media/services/entity-revisions`). `/media` keeps the
current revision a year, only for bytes read at or after it, and `cacheGet`
rewrites the revision inside cached payloads, so a correction changes the URL.
A picture table or column new to `/media` needs a trigger (a test checks).
Song covers come from outside stores and stay on the short lifetime. Production
SQL: `drizzle/manual/media-revision-prod.sql`.
A resize lane with 128 jobs waiting answers the placeholder, uncached.

Music audio and video are never kept on the server: only Cloudflare keeps them
(`@media/services/music-edge`). `/media/music/:id/(audio|video)` answers ranges
and is never cached; `…/file` answers the whole file with
`Cloudflare-CDN-Cache-Control` and its length, read into memory first: Bun sends
streams without `Content-Length`, and Cloudflare cannot cut ranges without it. The first play streams from the first path while
the server has Cloudflare fetch `/file`; later plays get a `302` to it.
Cloudflare drops `Range` on cacheable paths, so it needs a last Cache Rule
"Bypass cache" for `/media/music/*` paths ending in `/audio` or `/video`.
A request with `x-music-warm` only gets the file ready (`warmMusicFile`): the
next song once the current one is 10 s ahead, and the video when the pointer
reaches its button.

### AI module

Server-side AI over free providers (Groq, Cloudflare Workers AI, OpenRouter,
Gemini, Z.ai, Requesty, Cohere, NVIDIA, Kilo, OVHcloud), rotated
within their quotas. Keys (`AI_*`) are optional; without any, runs
answer `unavailable` and the app still boots. Two layers:

- `@lib/ai` (`src/lib/ai/`) — engine: providers, quota, cooldown, runner,
  executors. The only code that imports `ai` and `@ai-sdk/openai-compatible`.
- `@ai` (`src/domains/ai/`) — our agents and their data. The only code that
  imports `@lib/ai`; it imports no other domain.

`no-restricted-imports` (`bunfig.toml` `[lint]`) enforces both, except where it
is off (tests, `scripts/`, `e2e/`) and in `.astro` files, which `bun lint` does
not lint.

**Define an agent** (in `src/domains/ai/agents/<name>/`):

```ts
import { defineAgent } from '@ai/agents'

const titler = defineAgent({
  name: 'titler',
  instructions: 'Write a short Spanish headline.',
  inputSchema: z.object({ story: z.string() }),
  outputSchema: z.object({ title: z.string() }),
  limits: { maxOutputTokens: 200, timeoutMs: 20_000 }, // default 1024 / 30 s
})
const result = await titler.run({ story }) // never throws
const title = result.ok ? result.output.title : fallbackTitle
```

Models that reason get `reasoningTokens` on top of `maxOutputTokens`, and a
response cut by length is invalid output. A model states `minTimeMs` when it is
slow (Cloudflare 15 s, Requesty 60 s): an attempt with less never chooses it,
so set `limits.timeoutMs` above it to use it. `maxPromptChars` (OVHcloud, 1000)
skips a model for longer requests.

A 4xx a provider answers about the request rotates without cooldown (the
charge stays); a second provider answering one ends the run as `bad-request`.
Those, and 402/404/410/413, log a warning with agent, provider, model and status.
A provider entry with `toolCall400IsInvalidOutput` (Groq) reads a 400 on a
request with tools as invalid output.
A timeout cools a model only when the attempt had at least 10 s (and was not
cut by the caller's budget).

`limits.maxAttempts` bounds the models one run tries (no bound by default).
A result, or its error, gives `attempts` (models tried) and `requests` (requests
sent to providers, each step of a tool loop included).

`limits.maxQuotaShare` (default 1) lowers every day and month limit for that
agent's reservations; the image search agents use `0.6`, so the rest stays for
other agents.

`result.error.reason` is `unavailable`, `exhausted` or `failed`. Never put user
data in instructions or input, and never log prompts, outputs or SDK errors.

**Define a tool** in the domain that owns the data
(`src/domains/<d>/tools/<name>/`, exported by `@<d>/tools`), over one of its
services; no mapper of its own, no repository or `@db` (the lint rules block both):

```ts
export const animeByIdTool = defineTool({
  name: 'anime_by_id',
  description: 'Facts of one anime by its MyAnimeList id.',
  inputSchema: z.object({ id: int32IdSchema }), // untrusted: cap everything
  outputSchema: z.object({ title: z.string(), year: z.number().nullable() }),
  run: async ({ id }) => (await animeService.getAnimeDetails(id)).value,
})
// The agent names its tools; the feature that runs it passes them in:
const writer = defineAgent({ ...spec, tools: ['anime_by_id'] })
await writer.run(input, { tools: [animeByIdTool] })
```

Tools only read and keep the parental floor. `outputSchema` is a strict allow
list (`z.object` only, checked at definition): other fields are dropped, and a
result that does not fit answers `{ error }`. `'Unknown'` and the empty
synopsis text become null, and 0 only in the fields a tool names in
`zeroMeansUnknown`. One call is waited for `timeoutMs` (5 s), then the model
reads `{ error: 'timeout' }`, on later models too. Strings are cleaned
(`@lib/ai` `sanitize`: HTML tags and comments, invisible characters, 4000 per
field; agent input too) and results go in `<data>` blocks. An agent names the
input fields holding outside text in `external: ['article']`, sent the same
way. `staff_by_id` hides people with nothing outside adult entries. `search_catalog` is the site search over all
eight catalogs, with the same floor. Current tools: `anime_by_id`, `manga_by_id`, `search_catalog`,
`character_by_id`, `staff_by_id`.

With tools, only `text` models marked `tools: true` are selected. Each model
request reserves its own quota; `limits.maxSteps` (default 4, at most 8) bounds
them, the last one must answer (`toolChoice: 'none'`, or no tools for a
provider with `noToolChoice`; `dropsReasoningHistory` sends no reasoning back), and two tool calls per step are run. A failure
or a spent quota mid-conversation starts over on the next model.

**Add a provider** (OpenAI-compatible): one data file in
`src/lib/ai/providers/entries/` (base URL, env key name, terms,
`trainsOnInputs`, source URL, reset `timeZone`, account limits, models with
`modality`, `structuredOutput`, own limits and unit `rates`), one line in its
`index.ts`, the key in `src/config/env-ai.ts` and `.env.example`. No selection,
quota or runner code changes. Keys are `AI_<PROVIDER>_API_KEY` (Cloudflare:
`AI_CLOUDFLARE_ACCOUNT_ID` and `AI_CLOUDFLARE_API_TOKEN`); OVHcloud takes
none. A `vision` model also states
`vision` (images, bytes and tokens per image). Unpublished limits are
conservative and commented `Assumption` in the entry. NVIDIA has no vision
model: its terms ban personal data. Every provider with its key set is active,
whatever its `terms`; `AI_PROVIDER_DENYLIST` turns ids off. An entry without
`keyEnv` needs no key and stays off until `AI_KEYLESS_PROVIDERS` names it. One
account per provider.

Limit units are `requests`, `tokens`, a usage name (`images`, `characters`,
`audioSeconds`) or a provider unit (`neurons`) with a per-model rate. Windows
are minute, hour, day or month. Account limits are shared by all its models.

**Agents** may set `models: { prefer, exclude }` (provider or model ids);
preferred ones are tried in the order listed.

**Vision agents** (`modality: 'vision'`) take images next to the input, as
bytes (`image/jpeg`, `png` or `webp`), never URLs; strings between them are
sent as text, in order. Text agents cannot receive them (type and runtime):

```ts
await identifier.run(input, {
  images: ['Query image:', { bytes, mediaType: 'image/jpeg' }],
  budgetMs: 5000,
})
```

Each model states `vision.maxImages`, `maxBytes`, `tokensPerImage` (reserved
per image) and optionally `mediaTypes`; a model that cannot take the request is
skipped without spending quota, and if none can, the run is `unavailable`.
Image bytes never reach logs, records or errors.

Image search runs on two vision agents (`anime-identification`,
`anime-entry-match`), with no key of its own: it uses whatever vision provider
is configured, Gemini first and then Groq, never NVIDIA. Its answer is
learned as a hash only when a grounded match against our cover confirms it.

`run(input, { signal, budgetMs })` shares one time budget between attempts; none
starts with less than `limits.minAttemptMs` (3 s) left. A caller abort charges
quota like a timeout and cools nothing, as does a timeout cut by the budget. `text`
and `vision` have executors; other modalities answer `unavailable`. A new one
is an `AiExecutor` file in `executors/` plus a line in its `index.ts`.

**Quota rule:** free allocations only, never a paid fallback. Before each call
the worst case is reserved atomically in Dragonfly (account and model limits,
all or none, fixed windows in the provider time zone), then corrected to the real usage. It is released
only when the request never left (connection or DNS error); timeouts, aborts,
429 and other failures keep it. No Dragonfly, no call.

**Usage history:** every provider call goes to a recorder. The first agent run
connects `@ai/repositories/ai-usage`, which logs it and stores one `ai_call`
row (no prompts or outputs).

## Commands

| Script                     | Purpose                                                                                                                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun install`              | Install dependencies (Bun only — never npm/yarn/npx)                                                                                                                                                            |
| `bun run dev`              | Astro dev server                                                                                                                                                                                                |
| `bun run build`            | Production build (Bun server, `dist/server/entry.mjs`)                                                                                                                                                          |
| `bun run preview`          | Run the built Bun server locally (`bun run dist/server/entry.mjs`; build first)                                                                                                                                 |
| `bun run format` | Formatter (`bun fmt`; `.prettierrc`, `.astro` through `prettier-plugin-astro`) |
| `bun run check` | `bun lint` + `bun fmt --check` + project conventions (exit non-zero on errors) |
| `bun run check:write` | `bun lint`, applying safe fixes |
| `bun run test` | Unit suite (`bun test --parallel`; TDD — see Testing below). DB-integration specs auto-skip (no `RUN_DB_TESTS`) |
| `bun run test:watch` | `bun test` watch mode |
| `bun run test:integration` | Integration specs (`*.integration.test.ts`) against a **real Postgres** (`RUN_DB_TESTS=1`; needs the docker stack + `db:migrate` + `db:seed:e2e`; the storage spec also needs the `storage` profile and `S3_*`) |
| `bun run test:e2e`         | Playwright E2E — builds + boots the Bun artifact, runs `e2e/` against real Postgres + Dragonfly (see Testing below)                                                                                             |
| `bun run test:e2e:ui`      | Playwright interactive UI mode                                                                                                                                                                                  |
| `bun run test:e2e:install` | One-time: install the chromium browser for the `ui` project                                                                                                                                                     |
| `bun run db:seed:e2e`      | Seed the deterministic rows the E2E specs assert against                                                                                                                                                        |
| `bun run check:types` | Typecheck `.ts` + `.astro` (`astro sync && bun check --runExternalCode`, with the `@astrojs/ts-content-mapper` content mapper) |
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
- Code + unit and Playwright tests — the executable truth.

**For every feature, agents must:**

1. Read `AGENTS.md` and, if a feature is active, its `odd/tasks/<feature>.md` (through `## Log`) before writing code; then the relevant `docs/specs/`.
2. Follow the feature document's `## Tasks` one at a time, in dependency order.
3. Do **not** invent work outside the tasks; if a task is ambiguous, ask the user.
4. Commit each work-unit slice with a Conventional Commit; record the commit holding each task in the feature document.
5. Run the Verification gate (below) before opening a Pull Request.
6. Never skip phases — no large-feature coding before the feature document exists.

**The Lifecycle (all agents):** every task passes through `READ → EXPLORE → DOUBT → VERIFY → RELEASE` on top of the 7 ODD steps, codified in the `development-lifecycle` skill in `.opencode/skills/`. Key gates:

- **TDD**: logic changes are written test-first with **`bun test`** (`bun run test`); a failing test precedes the fix (`test-driven-development` skill).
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

- `bun run format` — `bun fmt` (single quotes, no semicolons, 80 col, LF; settings in `.prettierrc`).
- `bun run check` — `bun lint` (rules and import boundaries in `bunfig.toml` `[lint]`), format verification and `check:conventions`.
- `bun run check:types` — `bun check` over `.ts` and `.astro` files (`astro sync` first, with the `@astrojs/ts-content-mapper` content mapper registered in `tsconfig.json`); catches wrong barrel exports and `.astro` module resolution. `--runExternalCode` is required because the mapper runs code from `node_modules`. `astro check` is not used.
- `bun run test` — `bun test` (TDD). Logical changes must carry tests.
- `bun run build` — catches type, config resolution, and prerender/SSR failures (env is validated at module import).

The gate above is the code-quality contract. **E2E (`bun run test:e2e`) is the blocking end-to-end layer in CI** (see Testing below); run it locally when changing runtime wiring — routes, middleware, auth, the response wrapper, or DB/cache paths — since those failures only surface against the running server. It needs the docker stack up (`docker compose up -d`) plus a migrate + seed.

**Test pyramid — three layers, each with a home in the flow:**

| Layer           | Command                    | What it proves                                                           | Where it runs              |
| --------------- | -------------------------- | ------------------------------------------------------------------------ | -------------------------- |
| **Unit**        | `bun run test`             | Logic in isolation (deps mocked via `vi.mock`)                           | `gate` job — every push/PR |
| **Integration** | `bun run test:integration` | Repositories against a **real Postgres** (`pg_trgm`, cascades, row caps) | `e2e` job — real stack     |
| **E2E**         | `bun run test:e2e`         | The built server _actually runs_ over HTTP + browser                     | `e2e` job — real stack     |

Pick the lowest layer that proves the behavior: default to unit; reach for integration only for SQL/index/persistence semantics a mock can't express; reserve E2E for cross-layer wiring (middleware, auth cookies, the response wrapper, CSRF). Full local run: `docker compose up -d` → `bun run db:migrate` → `bun run db:seed:e2e` → `bun run test` → `bun run test:integration` → `bun run test:e2e`.

**Unit (`bun test` + TDD):** logic is test-first. Specs import from `'vitest'`, which Bun serves natively (no Vitest package; importing `'bun:test'` changes how `vi` behaves). `bunfig.toml` `[test]` preloads `scripts/test/preload.ts`; `tsconfig.json` paths resolve the aliases; `test-env.d.ts` types the test APIs. `bun run test:coverage` also checks total line and function coverage with `scripts/test/coverage-gate.ts` (Bun measures no branches, and only files a spec loads). Put new tests under `__tests__/` mirroring the layer under test (e.g. `src/domains/<domain>/__tests__/services/`, `src/shared/__tests__/http/`). Follow the `test-driven-development` skill; a failing test precedes the fix. Modules that import `src/config/env.ts` (eager Zod validation) must mock it in tests with `vi.mock('@config/env')`.

**Integration (`bun test` + real Postgres):** repository specs named `*.integration.test.ts` live beside their unit siblings but are gated by `const enabled = !!process.env.RUN_DB_TESTS` + `describe.skipIf(!enabled)`, so the unit `gate` (no DB) auto-skips them and they never need a mock. `bun run test:integration` sets `RUN_DB_TESTS=1` and runs only those files serially (`bun test --isolate integration`, one file at a time, since they share one database) against the live `DATABASE_URL` — so the docker stack must be up and `db:migrate` + `db:seed:e2e` applied first (the anime-search spec asserts against seeded rows like "Cowboy Bebop" / an `Rx - Hentai` row; the search-history spec manages its own throwaway user). Add one only when the value is genuinely in the SQL/index/persistence behavior; otherwise prefer a unit test.

**E2E (Playwright):** a separate layer that proves the app _actually runs_, not just that the logic is correct. Playwright boots the real self-host artifact (the Bun server build, `dist/server/entry.mjs`, run with `bun run dist/server/entry.mjs` in CI and after `bun run build` locally) against a real Postgres + Dragonfly stack and asserts over HTTP (`api` project) and a browser (`ui` project) — the wiring unit tests skip: middleware, auth cookies, the response wrapper, Astro's CSRF `checkOrigin`, real DB/cache effects. Layout: `e2e/{api,ui,fixtures}`, config in `playwright.config.ts` (dedicated port `4331`; `webServer` builds+serves locally and readiness-gates on `/api/health/readiness`; `e2e/global-setup.ts` serially warms the server to avoid cold-start races). `REDIS_URL` is pinned to `localhost:6379` (the `.env` `dragonfly` hostname is Docker-network only). Run locally: `docker compose up -d` → `bun run db:migrate` → `bun run db:seed:e2e` → `bun run test:e2e:install` (once) → `bun run test:e2e`. **Scope guard:** E2E covers critical paths and cross-layer wiring, not exhaustive inputs — prefer a unit test unless the value is specifically the _integration of running parts_. Keep this layer lean. See `e2e/README.md`.

**CI/CD:** Two workflows. `.github/workflows/ci.yml` runs two blocking jobs on PRs and pushes to `master`: `gate` (code quality — `check`, `check:types`, `test`, `test:coverage`, `build`; see Verification gate for the local sequence) and `e2e` (real-stack layers against Postgres + Dragonfly service containers — migrates, builds the Bun artifact, seeds, then runs `test:integration` followed by `test:e2e`, uploading the HTML report). Both must pass to merge. CI does not run `format` or `astro sync` directly, so `bun run format` must be run locally before pushing to keep CI green. `.github/workflows/deploy.yml` is CD-only — builds the Docker image and pushes it to GHCR (`ghcr.io/<owner>/anidev-v2`, `:latest` + `:<sha>`) on pushes to `master`, then pins the Dokploy app to that `:<sha>` (`application.update` + `application.deploy`, over Tailscale). Auth to GHCR uses the workflow `GITHUB_TOKEN` (`packages: write`); no registry secrets are needed. Base images (`oven/bun`, `golang`, `alpine`, `postgres`, BuildKit) are pulled from `mirror.gcr.io` so Docker Hub auth outages never block CI or deploys.

**Skills:** Prefer the installed skills for domain tasks — `development-lifecycle` (the universal workflow), `better-auth-best-practices` (auth), `context7`/`find-docs` (library docs), `code-review` (two-axis diff review), `astro` (Astro framework), `impeccable` (UI craft), `frontend` / `presentational-container` (UI architecture), `tailwind-css-patterns` (Tailwind styling), `web-quality-audit` / `webapp-testing` (UI verification), `jsdoc-typescript-docs` (code documentation), `test-driven-development`, `doubt-driven-development`, `anidev-performance` (measured performance budget for every feature). Load them via the `skill` tool.

## Architecture (Domain-Driven + Presentational-Container)

### Layered structure

```
src/config/     → env validation (Zod, eager at import), site config, public routes
src/lib/        → infrastructure: auth, db, cache, monitoring
src/domains/    → business slices: ai/ anime/ auth/ manga/ media/ music/ news/ party/ people/ player/ producer/ news/ search/ seo/ settings/ streaming/ tv/ user/
src/pages/      → Astro pages + API routes (file-based routing)
src/middleware/  → session middleware (auth-middleware.ts, registered in astro.config.mjs)
src/layouts/    → app shell: base-layout + shell components (header) that compose domains
src/shared/     → cross-cutting: http/ errors/ schemas/ components/ utils/ — never imports src/domains or src/layouts
```

Dependency direction: `pages → layouts → domains → shared → lib/config`. `src/shared/**` and `src/lib/**` must not import any domain alias, `@layouts` or `@middleware` (`no-restricted-imports` in `bunfig.toml` enforces it).

### Domain vertical slice

Each domain has: `cache/ components/ errors/ mappers/ repositories/ schemas/ services/ types/` (optional: `middleware/`, `policies/`, `utils/`, `config.ts`). Goals:

- `ai` — our AI agents and their usage data; the only importer of `@lib/ai` and
  an importer of no other domain
- `anime` — anime data APIs, mapping from MAL
- `music` — music data APIs
- `news` — our articles about catalog events: composer, published reads and the public pages
- `media` — image proxy/optimization (`sharp`) + Redis cache
- `auth` — Better Auth plumbing, login/register/session
- `user` — user resources, policies
- `manga`, `people`, `producer`, `search`, `seo`, `streaming` — catalog, taxonomy, search, sitemaps and the stream/provider pipeline
- `player` — playback: episode/audio/manga/YouTube engines, cast, commands, filters, manga sources
- `settings` — user settings catalog, pages and schemas
- `news` — our own articles about catalog events: read side of published articles and the draft composer; tables `news_story`, `news_signal` (written by the scraper), `news_article`, `news_story_entity`, `news_article_event` (history)
- `party` — AniParty synchronized rooms: room/member persistence, live playback + queue state in Dragonfly, command sequencer, WebSocket stream with SSE fallback (spec in `docs/specs/party/`)
- `tv` — TV mode (`/tv`): focus engine for a remote, its pages' views and its player UI over the `player` engines (spec in `docs/specs/tv/`)

Strict barrel exports at every level. Production code imports a unit through its barrel; tests may import unit internals (white-box) and `vi.mock` targets the leaf module, not the barrel.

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

- A component is **already** a unit folder — `name/name.astro` + `index.ts` barrel.
  UI keeps the **named** file (`anime-details/anime-details.astro`), not a generic `component.astro`.
  Naming: kebab-case for folders and `.astro`/`.ts` files; PascalCase only for React components (`MiniPlayer/MiniPlayerView.tsx`).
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
- **Keep SSR streaming**: a page-level `await` blocks all HTML until data resolves. For slow or below-the-fold data the page calls the service without awaiting and passes the Promise as a prop (`results: Promise<SearchResults>`); the component does `const data = await Astro.props.results`. The component still imports no service and earlier HTML streams first (Astro recipe "Use streaming to improve page performance"). Showcase entries pass `Promise.resolve(fixture)`.
- Each component lives in its own directory: `name/name.astro` + `index.ts` barrel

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

### Feedback: toaster y confirmación

Hay un solo toaster y una sola confirmación, en `src/shared/components/`,
TypeScript plano (sirven en scripts `.astro` y en islands), montados por
`base-layout.astro` y dibujados en la top layer (sobre el player en fullscreen).

- **Notificar:** `toast()`, `dismissToast()` y `toastAfterReload()` desde
  `@components/toaster`. Kinds: `success`, `removed`, `added`, `info`, `error`,
  `working`. 4 s, 8 s con acción; `error` y `working` se quedan; máximo 3; el
  mismo `id` reemplaza en su sitio. `isOptional` es para noticias de paso: no
  se muestra si desplazaría un `Undo` o un error.
- **Preguntar:** `await confirmAction({ anchor, title, body, confirmLabel })`
  desde `@components/confirm`; devuelve `'confirm'`, el id de una alternativa o
  `null`. Pasa siempre el botón pulsado como `anchor`. Tonos `danger`
  (por defecto) y `default`.
- **Regla:** pequeño y reversible, solo toast con `Undo`; reversible pero
  costoso, confirmación y `Undo`; irreversible o que afecta a otros,
  confirmación sin `Undo`.
- **Undo real:** restaura exactamente lo quitado (orden, posición, puntajes,
  favoritos) y avisa su propio fallo. El éxito se dice cuando el servidor
  aceptó (revisa `response.ok`); un cambio optimista se revierte con un toast de
  error.
- **Se queda inline:** errores de campo, `FormAlert`, errores del input de chat
  y de un picker dentro de un diálogo abierto, loading, buffering, estados
  vacíos, stage cards, tarjetas de reanudar y siguiente episodio, avisos de
  crash y de enhancement, `DirectionToast`.
- No crees avisos, píldoras, diálogos de confirmación ni botones de doble
  pulsación propios.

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
- `/showcase` está enlazado desde `/docs` (nav Related) y `/design-system`. El catálogo agrupa por dueño (chips `?owner=`) con un buscador; las tarjetas con vista previa se declaran en `showcase/previews.ts` (solo lo que dibuja un mockup). La página de componente tiene presets de ancho (`?width=mobile|tablet|desktop`), controles con el valor cargado, badge `live`/`fixture`, botón copy-link, tabla de props y anterior/siguiente.
- JSDoc: `@module` por archivo, `@remarks`/`@see`/`@example` en miembros
  públicos, e `interface Props` tipada que auto-documenta la API.

### Max file size

**≤150 lines per file.** When touching a file near/over that limit, refactor by responsibility. Do not rely on an exact count of offenders — it changes.

## Path Aliases (tsconfig + Vite)

`@` (`src/`, only for paths no alias covers, e.g. `@/pages/...`), `@styles`, `@ai`, `@anime`, `@manga`, `@auth`, `@media`, `@music`, `@news`, `@player`, `@streaming`, `@tv`, `@user`, `@settings`, `@party`, `@search`, `@producer`, `@seo`, `@people`, `@shared`, `@lib`, `@config`, `@middleware`, `@layouts` (→ `src/layouts`), `@http`, `@components`, `@hooks`, `@stores`, `@utils`, `@db` — all map to `src/` subdirectories (declared in `tsconfig.json`, which `bun test` reads, and in `astro.config.mjs`). Tests-only: `@e2e` (`e2e/`) and `@scripts` (`scripts/`). Each domain has its own alias (`@ai`, `@anime`, `@auth`, `@manga`, `@media`, `@music`, `@news`, `@party`, `@people`, `@player`, `@producer`, `@search`, `@seo`, `@settings`, `@streaming`, `@tv`, `@user` → `src/domains/*`); the old generic `@domains/*` is removed and blocked by the `no-restricted-imports` lint rule (along with `@/shared/*`, `@/domains/*`, `@/lib/*`). **Never use `../` imports** — `./` only for files in the same folder; pick the most specific alias (`@config`, not `@/config`); `@/…` only for paths no alias covers (`@/pages/...`). The app version comes from `APP_VERSION` (`@config/version`, a Vite `define`), never from importing `package.json`. `@hooks` (`src/shared/hooks/`) and `@stores` (`src/shared/stores/`) are reserved for client-side React hooks and Zustand stores — the directories do not exist yet; create them with the first feature that needs them.

## API Route Patterns

Two composition styles:

1. `withZodValidation(schema)(handler)` — validates `{ params, query, body }` as single Zod object, returns 400 on failure
2. Error handling: `withErrorHandling(handler)` (try/catch wrapper) OR manual try/catch + `mapErrorToHttp(error)`

`withZodValidation` reads JSON only (1 MiB cap). File uploads skip it: profile image routes (`PUT /api/user/:userId/avatar|banner`, `multipart/form-data`) call `readImageUpload(request)` from `@user/utils/image-upload` inside `withErrorHandling`, after the session/owner/storage checks, so rejected callers never make the server buffer the body (5 MiB cap, `413 REQUEST_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`). Uploads are rate-limited separately (`rl:upload:<ip>`, 10/min), and so is the list import (`POST /api/user/lists/import`, `rl:import:<ip>`, 5/min). `POST /api/search/image` has `rl:image-search:<ip>` (10/min). The news AI rewrite and "Check changes" share `rl:news-ai:<editorId>` (6/min), charged after the editor check. `/api/auth/password-strength` has `rl:password:<ip>` (60/min) and `/api/auth/verify-email` has `rl:verify-email:<ip>` (10/min). The crowd scene contribution routes have their own buckets: `POST /api/scene/contribute/session` `rl:scene-session:<ip>` (30/min) and `POST /api/scene/contribute/batch` `rl:scene-batch:<ip>` (20/min). `/api/party-rooms/**` shares one bucket (`rl:party:<ip>`, 300/min; `PARTY_PATH` in `@middleware/rate-limit`), which includes the WebSocket upgrade `GET /api/party-rooms/:code/ws`. `/media` has two buckets: the middleware applies a loose `rl:media-hit:<ip>` ceiling (3000/min) to every request, and the route charges the strict `rl:media:<ip>` budget (300/min) only on cache misses, streamed media and `400`s (`chargeMediaMiss` / `withMediaMissBudget` in `@middleware/rate-limit`). Uploaded objects live in `@lib/storage` under server-generated keys and are served from `S3_PUBLIC_URL`, not `/media`.

**Stored safety/popularity columns:** `anime.is_adult`, `manga.is_adult`, `music.is_safe` and `music.popularity` are derived columns, never written by the app. PostgreSQL triggers (migration `0033`, functions `anime_adult_value`, `manga_adult_value`, `music_safe_value`, `music_popularity_value`) keep them correct for any writer, the external scraper included, when genres, ratings, `members` or `anime_music` links change. The parental-floor helpers (`safeAnimeFloor`, `safeAnimeSql`, `safeMangaSql`, `safeMusicFilter`) and the music popularity sort read these columns. The adult genre/rating names live as literals inside those SQL functions and must stay in sync with `ADULT_RATINGS`, `ADULT_GENRES`, `ADULT_GENRES_WHEN_UNRATED` and `ADULT_MANGA_GENRES`; renaming a `genre` row does not recompute the flags. Production applies the SQL by hand: `odd/tasks/db-query-optimization-prod-t4.sql`.

**Cache versions:** every versioned Dragonfly payload reads its `:vN` from the `CACHE_VERSIONS` map (`src/lib/cache/versions.ts`, re-exported by `@lib/cache/config`); key builders interpolate it (`` `anime:full:v${CACHE_VERSIONS.animeFull}:${id}` ``), never a literal. We bump the version instead of invalidating keys: start-first deploys run old and new containers together and a rollback must find its own keys, so new code writes fresh keys and old ones expire by TTL. Bump an entry whenever the cached payload changes shape or content. `src/lib/cache/__tests__/cache-versions.test.ts` fingerprints each payload's shape (key paths + value types, built from committed fixtures) against `__tests__/support/cache-fingerprints.ts` and fails with the cache name when a shape changed without a bump (then bump the version **and** update the row). It cannot see content-only changes (same shape, e.g. a new href format) or optional fields a fixture omits; those still need a manual bump, as do the caches listed in `UNGUARDED`. Emergency only, never in a deploy: `bun scripts/cache/purge-prefix.ts --prefix anime:full:v5` is a dry run that counts matches (all origins and `:stale` copies); add `--yes` to `UNLINK` them (prefix must be 8+ chars, contain `:`, no glob characters).

**Public edge cache:** user-independent `GET` routes are wrapped with `withPublicCache(profile)` from `@http/public-cache` (outermost, around `withZodValidation`), which sets `Cache-Control: public, max-age, s-maxage, stale-while-revalidate` so Cloudflare (cookie-less requests only) can cache them. Profiles in `PUBLIC_CACHE_PROFILES`: `SHORT` (60/300/3600 — lists, search, carousel, trending) and `LONG` (300/3600/86400 — per-id details); the edge TTL must not exceed the route's Dragonfly TTL. Only a fresh `200` is public: stale serves (`x-stale: true`), responses setting cookies and non-200s get `no-store` (a non-200 keeps a `Cache-Control` the route set). Use it **only** for routes whose body never depends on `locals.user`/cookies/headers and whose anonymous requests have no side effect a cache hit would skip; never on `/api/stream`, `/api/auth`, `/api/user`, `/api/party-rooms`, `/api/search-history`, `/api/health`, signed/lazy-resolved routes (manga chapters/pages/image, music `sources`/`preview`/`lyrics`) or any non-`GET`.

**Entity page URLs:** every entity page is `/<section>/:id/:slug[/:tab]` (`src/pages/<section>/[id]/[slug]/[...tab].astro`) and the bare `/<section>/:id` 301s to it. Songs are the exception in layout only: `src/pages/music/[id]/[...slug].astro` serves `/music/:id/:slug` (title slug via `buildCatalogHref('music', …)`; `/music/:id` is canonical for a title with no slug). News articles are `/news/:id/:slug` (`src/pages/news/[id]/[...slug].astro`); the bare id and a stale slug 301 to it, and anything but a published article is a 404. Link emitters must use the slug URL (`buildCatalogHref`, `getMusicRoute(id, title)`, `buildArtistTabHref`).

**Public HTML edge cache:** `applyHtmlCache` (`@middleware/html-cache`, called from `auth-middleware.ts`) stamps public `Cache-Control` and `Cache-Tag: html` (purged on deploy) on page HTML (`GET`, `200`, `text/html`) for anonymous and signed-in visitors alike; those requests skip session resolution, so the HTML must be user-independent: user chrome, appearance/theme, anime list state and watch progress hydrate on the client via `/api/user/me`, `/api/user/lists` and `/api/user/watch-progress`. Windows (browser / edge / stale, seconds):

| Pages                                                                                                                                                                                                                   | Window             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Detail pages `/(anime\|character\|staff\|studio\|magazine\|artist\|music)/:id/:slug[/:tab]` and `/partials/anime/**` tabs                                                                                               | 60 / 86400 / 86400 |
| Anime `episodes` tab (and partial, they list new releases), every manga page (latest chapter, chapter refresh), episode pages, `/music`, `/search/**`, static pages, `/showcase`, `/design-system`, other catalog paths | 60 / 3600 / 86400  |
| `/anime`, `/calendar`, `/partials/calendar/season`                                                                                                                                                                      | 60 / 3600 / 300    |
| `/`, `/welcome` (the home is randomized)                                                                                                                                                                                | 30 / 3600 / 300    |
| `/news`, `/news/:id/:slug` (a correction must show soon)                                                                                                                                                                | 60 / 900 / 300     |
| `/party` only, never `/party/:code` (it lists open rooms)                                                                                                                                                               | 30 / 60 / 60       |

A release that a cached copy could outlive (within 48 h) cuts an anime page to at most `max-age=60, s-maxage=3600` without stale serving (`releaseCacheControl`); the anime page passes the hero's premiere too (`resolveHeroPremiere`). A page missing a section because its load failed takes `max-age=30, s-maxage=300` without stale serving: loaders call `markLoadFailure`/`markRejected` (`@lib/observability/load-failure`) before the response is returned. When a release also cuts that page, the shorter window wins. Excluded: the review queue (`/news/review/**`), `/party?code=` (it needs the session and redirects), signed-in `/search/**` (personalized; the Cloudflare zone also bypasses `/search` for requests with a session cookie), manga chapter pages (`/manga/:malId/chapter/**`, signed URLs) and any manga request carrying the `manga-language` cookie (the page varies by it; `?lang=` is part of the cache key). A `Cache-Control` the route already set wins (except a longer public window on a page with a failed section, see above); `Set-Cookie` responses get `no-store`. Cloudflare needs a Cache Rule making these HTML paths (`/news` included) cache-eligible (respect origin `Cache-Control`): it does not cache HTML by default. Keep the `manga-language` cookie exclusion in that rule.

**View variants:** list size (12, 24, 48) and title language travel in the `anidev-view` cookie (`@utils/list-size`). The server draws the page for it: lists read `Astro.locals.listSize`, and `@middleware/title-language` writes the titles of `data-title-en` / `data-title-ja` elements. A page is public only when the cookie and the `?_view=` a Cloudflare rule adds agree; otherwise `private, no-store`. Rules: `docs/runbooks/view-variants-cache.md`. A new paged list takes its size from `Astro.locals.listSize`.

Stream edge caching: `/api/stream` signed URLs use an expiry rounded up to 6h windows (`quantizedExpiry`), so every viewer of a source gets identical URLs. Full `200` segments, keys, mp4 and vtt are sent `public, max-age=86400, s-maxage=86400, immutable`, playlists `public, max-age=60, s-maxage=300`, and `206` or any error is `no-store`. Cloudflare needs a Cache Rule for path `/api/stream/*` with 'Eligible for cache' and 'Use cache-control header if present, bypass cache if not'; without that rule nothing here is cached.

**Compression:** Cloudflare compresses HTML, CSS, JS, JSON, SVG and XML, and keeps an encoding the origin already applied. The origin compresses only two things. `bun run build` writes `.br` (quality 11) and `.gz` siblings of the text files over 1 KB in `dist/client` (`scripts/client-build/precompress.ts`), which `server/precompressed.ts` serves by `Accept-Encoding` with `Vary`, their own ETag and no ranges (a `Range` request gets the plain file). `server/compress-stream.ts` compresses the complete `200` subtitle, storyboard and playlist bodies of `/api/stream` over 1 KB, which the edge leaves plain; segments, keys, mp4, `206` and errors are never touched. HTML and JSON are not compressed at the origin: the edge already does it, streamed pages would need a flush per chunk, and `/api/auth`, `/api/user` and pages that mix a secret with visitor-controlled text would be exposed to BREACH-style length probing.

**Bun server and WebSockets:** `dist/server/entry.mjs` is `server/astro-entry.ts` (the adapter `serverEntrypoint`, wired in `astro.config.mjs`), which runs `Bun.serve` on `HOST`/`PORT`: static files of `dist/client` (`server/static-files.ts`: weak ETag and ranges; `server/static-cache.ts`: `_astro/*` immutable for a year, `/magazines/*`, `/placeholders/*`, `/placeholder.webp` and favicons one day + a week of stale-while-revalidate, the rest `max-age=0`), then the Astro app (`server/request-handler.ts`), then graceful `SIGTERM` shutdown (stop accepting, close sockets with `1012`, force after 10 s). `server/` has no aliases except `@lib/ws`; Bun types are declared locally in `server/bun.d.ts` (not `@types/bun`, which changes the global `fetch` type). A route accepts a WebSocket by running its normal checks and answering with `acceptUpgrade(attach)` from `@lib/ws` (an empty `204` carrying a one-time `x-ws-ticket`); the server redeems the ticket with `server.upgrade`, so session, rate limit and authorization run in the Astro pipeline and the session logic (`WsAttach`) stays in the domain. Only AniParty uses it today (`GET /api/party-rooms/:code/ws`, `@party/events` `createPartyWsAttach`, shared `createRoomFeed` with the SSE stream); under `astro dev` there is no Bun server, so the client falls back to SSE.
