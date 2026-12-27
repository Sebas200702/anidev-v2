<p align="center">
  <img src="./docs/readme/banner.svg" alt="AniDev: every anime, manga and song, in one open catalog." width="880">
</p>

<p align="center">
  <a href="https://github.com/Sebas200702/anidev-v2/releases"><img alt="Release" src="https://img.shields.io/github/v/release/Sebas200702/anidev-v2?style=flat-square&labelColor=121212&color=4a89ff"></a>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-4a89ff?style=flat-square&labelColor=121212"></a>
  <img alt="Astro 7" src="https://img.shields.io/badge/Astro-7-4a89ff?style=flat-square&labelColor=121212">
  <img alt="Bun" src="https://img.shields.io/badge/Bun-runtime-4a89ff?style=flat-square&labelColor=121212">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-database-4a89ff?style=flat-square&labelColor=121212">
</p>

<p align="center">
  <a href="https://anidev.app"><b>Live site: anidev.app</b></a>
</p>

AniDev is an open **catalog to discover anime, manga and anime music**, with a
built-in player: search, entity pages, lists, watch progress, onboarding and
preferences, and optimized streaming, served by a fast SSR backend. It is free, ad-free and open
source. AniDev v2 re-does the original AniDev from zero on a new stack (Astro
SSR + PostgreSQL + Dragonfly + Rustrak) and ships incrementally through
ODD-tracked features; see [Current status](#status) for what exists today.

<table>
  <tr>
    <td width="25%" valign="top">
      <b>DISCOVERY</b><br>
      <sub>Advanced search with genre, studio, rating, year, season and status filters, indexed free-text (<code>pg_trgm</code>), a fail-closed parental floor and per-user search history. Entity pages with tabs for anime, manga, music, people and producers.</sub>
    </td>
    <td width="25%" valign="top">
      <b>UNIFIED PLAYER</b><br>
      <sub>One persistent player for video, music, karaoke and the manga reader: mini player, queue, crossfade and gapless, episode failover and resume, word-synced lyrics.</sub>
    </td>
    <td width="25%" valign="top">
      <b>ANIPARTY</b><br>
      <sub>Synchronized watching and listening rooms for any media kind: server-authoritative playback and queue, revision-sequenced commands, SSE events and roles. Backend done; UI pending.</sub>
    </td>
    <td width="25%" valign="top">
      <b>SELF-HOSTED</b><br>
      <sub>PostgreSQL, Dragonfly, Rustrak and optional MinIO via docker compose. Dokploy in production, with CI gates and automatic SemVer releases.</sub>
    </td>
  </tr>
</table>

<h2 id="status"><img src="./docs/readme/heading-status.svg" alt="Current status" width="880"></h2>

Foundations, catalog, search, entity pages, the unified player (video, music,
karaoke, manga reader) and onboarding are shipped **with UI**. What remains is
four concrete fronts: **the AniParty UI, anime recommendations, the Track D data
run and the social layer** (see [`ROADMAP.md`](./ROADMAP.md) for the full
domain table).

- **Shipped**: auth (email/password, Google), catalog and advanced search, anime and manga entity pages with tabs, manga reader, music with synchronized lyrics and playlists, the unified media player, user onboarding, preferences, lists and watch progress, on-demand streaming behind a signed `/api/stream` proxy, image proxy, rate limiting, CSP, `Server-Timing`, anonymous HTML edge cache.
- **AniParty (`party-rooms`) backend**: complete. Spec: [`docs/specs/party/`](docs/specs/party/spec.md); player contract: [`player-contract.md`](docs/specs/party/player-contract.md).
- **Infra and quality**: self-hosted PostgreSQL, Dragonfly, Rustrak and optional MinIO; Vitest unit + real-Postgres integration + Playwright E2E, CI gate, SemVer releases.
- **To build**: AniParty UI, anime recommendations, Schedule, public profile and own-lists pages, MAL/AniList import UI, social layer, notifications, PWA/offline, i18n.

<details>
<summary><b>Product vision (target feature set)</b></summary>

- **Modern design**: responsive, smooth `astro:transitions`.
- **Dynamic search**: debounced queries, advanced filters (genre, studio, rating, year, season, status).
- **Video playback**: high-quality anime streaming.
- **Collections and multiple lists**: Collection, Completed, To-Watch, Watching.
- **Progress tracking**: watch history and progress indicators.
- **Schedule system**: calendar view of upcoming releases.
- **User profiles and preferences**: avatar, accent color, parental control.
- **Image optimization**: resize / WebP · AVIF / quality via Sharp.
- **Redis caching**: fast API responses with configurable TTL.
- **Robust error handling**: AppError, HTTP mapping, security headers.
- **Code quality**: Biome + Prettier + Vitest (TDD).

</details>

<h2 id="stack"><img src="./docs/readme/heading-stack.svg" alt="Stack" width="880"></h2>

- **Runtime**: Bun (primary), Node.js ≥ 22.12.0
- **Framework**: Astro 7 SSR with the `@astrojs/node` adapter in standalone mode (`output: 'server'`)
- **Database**: PostgreSQL via Drizzle ORM (`pg` dialect)
- **Cache**: Dragonfly (Redis-compatible)
- **Auth**: Better Auth 1.7 (email/password, Drizzle Postgres adapter)
- **Monitoring**: Rustrak (self-hosted, Sentry-SDK compatible; no-ops when DSN unset)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite` plugin)
- **Validation / Logging**: Zod 4, Pino (`LOG_LEVEL`)
- **Quality**: Biome format+lint, Prettier (`*.astro`), Vitest (`@vitest/coverage-v8`)

<h2 id="quick-start"><img src="./docs/readme/heading-quick-start.svg" alt="Quick start" width="880"></h2>

```bash
git clone https://github.com/Sebas200702/anidev-v2.git
bun install
cp .env.example .env   # Windows: Copy-Item .env.example .env
bun run dev              # http://127.0.0.1:4321
```

Env vars are validated eagerly at import (`src/config/env.ts`); a missing/invalid
required value fails fast.

Developer surfaces on the same server (public, `noindex`):
[`/docs`](http://127.0.0.1:4321/docs) API reference ·
[`/design-system`](http://127.0.0.1:4321/design-system) tokens ·
[`/showcase`](http://127.0.0.1:4321/showcase) component playground (every
presentational component, driven prop by prop; the URL is the state).

<details>
<summary><b>Environment variables</b></summary>

| Variable                                    | Req | Notes                                                                  |
| ------------------------------------------- | --- | ---------------------------------------------------------------------- |
| `DATABASE_URL`                              | yes | PostgreSQL connection URL (`postgres://` / `postgresql://`)            |
| `REDIS_URL`                                 | yes | Dragonfly/Redis connection URL (`redis://` / `rediss://`)              |
| `APP_BASE_URL`                              | yes | Base URL (also Better Auth API_BASE)                                   |
| `BETTER_AUTH_SECRET`                        | yes | ≥ 32 chars                                                             |
| `SENTRY_DSN`                                | no  | Monitoring no-ops when absent                                          |
| `PUBLIC_SENTRY_DSN`                         | no  | Client-exposed mirror of `SENTRY_DSN` for browser capture              |
| `LOG_LEVEL`                                 | no  | `trace`\|`debug`\|`info`\|`warn`\|`error`\|`fatal`                     |
| `NODE_ENV`                                  | no  | Defaults to `development`                                              |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no  | Both or neither; enables Google sign-in                                |
| `S3_*` (endpoint, bucket, keys, public URL) | no  | All or none; avatar/banner uploads (MinIO or R2)                       |
| `MAL_CLIENT_ID`                             | no  | MyAnimeList list import (AniList needs none)                           |
| `STREAM_SIGNING_SECRET`                     | no  | Enables signed `/api/stream` URLs; unset → `404 STREAM_NOT_CONFIGURED` |
| `PROVIDER_SERVICE_*`                        | no  | On-demand episode source resolver (URL, secret, timeout)               |
| `MIRURO_SEAL_KEY`                           | no  | Streaming/manga provider plumbing (see `src/config/env.ts`)            |

There is **no** `BETTER_AUTH_URL` — the base URL is `APP_BASE_URL`.

For local development against the full self-hosted stack (PostgreSQL +
Dragonfly + Rustrak) run `docker compose up -d` and copy `.env.local.example`
→ `.env.local` (local credentials, separate from production). Object storage
(MinIO, for profile avatar/banner uploads) is optional and lives behind the
`storage` profile: `docker compose --profile storage up -d --build`.

</details>

<h2 id="development"><img src="./docs/readme/heading-development.svg" alt="Development" width="880"></h2>

<details>
<summary><b>Commands</b></summary>

| Script                                                  | Purpose                                                                                               |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `bun run dev`                                           | Astro dev server                                                                                      |
| `bun run build`                                         | Production build (Node standalone server, `dist/server/entry.mjs`)                                    |
| `bun run preview`                                       | Run the built output locally                                                                          |
| `bun run format`                                        | Biome format (excludes `.astro`)                                                                      |
| `bun run format:astro`                                  | Prettier on `.astro`                                                                                  |
| `bun run check`                                         | Biome lint + format check                                                                             |
| `bun run check:write`                                   | Biome lint + safe fixes                                                                               |
| `bun run check:types`                                   | TS 7 typecheck of `.ts` + `.astro` (`tsc` + `@astrojs/ts-content-mapper`)                             |
| `bun run astro sync`                                    | Regenerate `.astro/types.d.ts`                                                                        |
| `bun run test` / `test:watch` / `test:coverage`         | Vitest                                                                                                |
| `bun run test:integration`                              | Integration specs against a real Postgres (`RUN_DB_TESTS=1`; needs the docker stack + migrate + seed) |
| `bun run test:e2e` / `test:e2e:ui` / `test:e2e:install` | Playwright E2E (API + browser)                                                                        |
| `bun run db:seed:e2e`                                   | Seed the deterministic rows E2E asserts against                                                       |
| `bun run auth:generate` / `auth:migrate`                | Better Auth schema/migrations                                                                         |
| `bun run db:generate` / `db:migrate`                    | Drizzle migrations (PostgreSQL)                                                                       |
### Methodology: ODD + RDD

Organic Driven Development (ODD). Every request enters ODD automatically:
`AUTHORIZE → EXPLORE → RESOLVE UNCERTAINTY → CLASSIFY → TRACK → IMPLEMENT →
CLOSE`. Large authorized work is tracked in `odd/tasks/<feature>.md` (header,
`## Specs` quoting the user verbatim, `## Tasks`, `## Log`) plus a visible todo
list and work-unit commits (~400 changed lines) on a feature branch. Committed
behavior is documented under `docs/specs/` per capability; code + Vitest/Playwright
tests are the executable truth.

A universal lifecycle (`.opencode/skills/development-lifecycle`) applies to **all
agents**, with TDD (tests first) and a mandatory doubt review. **RDD**
(Receipt-Driven Development) adds an extra outside review for high-risk changes
via the user-owned switch (`gentle-ai review mode`); review evidence is
review-only and never authorizes delivery. See `AGENTS.md` for the full
contract — including the branching rule (never commit directly to `master`).

### Verification gate

Run these in order before a PR:

```plain
bun run format → bun run check → bun run check:types → bun run test → bun run test:coverage → bun run build
```

- **format**: Biome auto-formats on commit; the gate verifies consistency. `ci.yml` does not run `format` itself, so run `bun run format` locally before pushing to keep CI green.
- **Testing**: TDD-first with Vitest. Tests live under `src/**/__tests__/`,
  mirroring the layer under test. Modules importing `src/config/env.ts` must mock
  it via `vi.mock('@config/env')` (the runner doesn't load `.env`).
- Coverage runs through Vitest (`@vitest/coverage-v8`, scoped via `include`).

<h2 id="architecture"><img src="./docs/readme/heading-architecture.svg" alt="Architecture" width="880"></h2>

```
src/
├── config/       env validation (Zod, eager), site config, public routes
├── lib/          auth (Better Auth), db (Drizzle), cache, monitoring
├── domains/      business slices: anime/ auth/ manga/ media/ music/ news/
│                 party/ people/ player/ producer/ search/ seo/ settings/
│                 streaming/ user/
├── pages/        Astro pages + API routes (file-based routing)
│   ├── anime/ manga/ search/    pages
│   └── api/                     one folder per capability (see API routes)
├── middleware/   session middleware (auth-middleware.ts)
└── shared/       http/, errors/, schemas/, layouts/, components/, utils/
```

Domain vertical slice: `cache/ components/ errors/ mappers/ repositories/
schemas/ services/ types/` (each element in its own unit folder, see `AGENTS.md`). Data flows
`DB schema → Repository → Service → Page/API route`. Strict barrel exports; max
file size ≤ 150 lines. Path aliases (`@`, `@shared`, `@config`, …) map to `src/`
in `tsconfig.json`.

<details>
<summary><b>API routes</b></summary>

Everything is enveloped (see below). "public" = no session needed.

| Area         | Routes                                                                                                                                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth         | `POST /api/auth/login` · `register` · `logout` · `GET /api/auth/session` · Google `sign-in` / `callback` / `link`                                                                                          |
| Anime        | `GET /api/anime` · `carousel` · `:malId` · `full` · `characters` · `staff` · `episodes` (+ `:n`, `playback`, `skip-times`) · `media` · `music` (public)                                                    |
| Manga        | `GET /api/manga` · `:malId` · `full` · `chapters` · `chapters/:id/pages` · `image/:token` (public)                                                                                                         |
| Music        | `GET /api/music` · `:id` · `sources` · `preview` · `lyrics` · `play` (public)                                                                                                                              |
| Catalog      | `GET /api/search` · `search/all` · `preview` · `trending` · `producers` · `characters` · `people` (public)                                                                                                 |
| Playlists    | `GET /api/playlists` · `:id` · `like` (public read); own playlists, tracks, mixes under `/api/user/playlists` (session)                                                                                    |
| User         | `/api/user` · `:userId` (profile, `preferences`, `avatar`, `banner`) · `lists` · `lists/import` · `watch-progress` · `/api/search-history` (session)                                                       |
| Streaming    | `GET /api/stream/*` signed proxy with `Range` · `POST /api/stream/failures` (public)                                                                                                                       |
| **AniParty** | `/api/party-rooms` rooms · `time` · `:code` · `join` · `leave` · `heartbeat` · `close` · `members` · `commands` · `events` (SSE) — all need a session. See [`docs/specs/party/`](docs/specs/party/spec.md) |
| Health       | `GET /api/health` (liveness) · `/api/health/readiness` (db/cache probes) (public)                                                                                                                          |

Routes validate via `withZodValidation(schema)(withErrorHandling(handler, { responseSchema }))`
and respond enveloped as `{ data, status, error?, code?, meta? }`; the wrapper
optionally validates successful response data against a domain Zod schema
(`RESPONSE_VALIDATION_ERROR` → 500). `InfraError` responses map to `503`
with a `Retry-After` header and the error's `code` preserved; stale-serve
responses carry `meta.stale` surfaced as an `x-stale: true` header. Public
routes are listed in `src/config/public-routes.ts` (prefix-matched); everything
else requires a session. `/api/party-rooms` is deliberately **not** public.

</details>

<h2 id="operations"><img src="./docs/readme/heading-operations.svg" alt="Operations" width="880"></h2>

### Error monitoring

All handled errors are reported to a self-hosted Sentry-compatible backend
(Rustrak): server routes capture every error class — 4xx (`ValidationError`,
`AuthError`, `DomainError`) at `warning` level, 5xx (`InfraError`, unknown) at
`error` level — via `mapErrorToHttp`, and the browser SDK reports global errors
and unhandled rejections when `PUBLIC_SENTRY_DSN` is set (no-op otherwise).
Malformed media paths return `400 INVALID_IMAGE_PATH` rather than a 503.
Both DSNs are optional; monitoring is a no-op without them. Every response
carries `x-request-id`, and each request emits one structured access line
(`requestId`, `method`, `route`, `status`, `durationMs`, `actor`) that
correlates with error lines. Logs redact credentials/session material and
error lines carry whitelisted fields only.

Ops docs: [alert rules](docs/alerts.md) ·
[backup & restore](docs/runbooks/backup-restore.md) ·
[release rollback](docs/runbooks/release-rollback.md) ·
[incident triage](docs/runbooks/incident-triage.md).

### Versioning

**SemVer**, computed automatically from Conventional Commits on every merge
to `master`. Git tags and GitHub Releases are the source of truth for the
version; `package.json` and `CHANGELOG.md` follow them through a
`chore(release): vX.Y.Z` bot commit pushed to `master` after each release.

- `fix`/`perf`/`revert` → **patch** · `feat` → **minor** ·
  `BREAKING CHANGE:`/`!` → **major** · nothing releasable → no release.

**Release flow (automatic, `.github/workflows/deploy.yml`):**

1. Merge the PR to `master`.
2. The Docker image is always built once and pushed as `:latest` + `:<sha>`.
3. Then the release job computes `vX.Y.Z` if there is a releasable commit since the last tag.
4. It creates the tag and its GitHub Release, and retags the image as `:vX.Y.Z`.
5. It commits the updated `CHANGELOG.md` and `package.json` version back to
   `master` with the `RELEASE_DEPLOY_KEY` deploy key (the `master` ruleset's
   only bypass actor).

Never tag or bump the version by hand.

### Branching and commits

- Default branch `master`; never commit directly — branch `type/<slug>` and PR.
- Conventional Commits with scopes: `fix(auth): Handle expired token`.

<h2 id="roadmap"><img src="./docs/readme/heading-roadmap.svg" alt="Roadmap" width="880"></h2>

The product roadmap lives in [`ROADMAP.md`](./ROADMAP.md) — phases 0–7,
AniParty (synchronized rooms), and the data-platform track (Track D). The target architecture,
technical audit findings (`T-01`–`T-14`), domain contracts, and phased
execution plan live in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

Each item is delivered through ODD: track it in `odd/tasks/<feature>.md` (specs +
tasks) first, then implement, verify, and release per the gate above.

<h2 id="authors"><img src="./docs/readme/heading-authors.svg" alt="Authors" width="880"></h2>

AniDev v2 is created and maintained by:

- Sebastian Torregroza
- Santiago Torregroza

## License

MIT — see [LICENSE](./LICENSE).
