# Bun 1.5 + dependency update + Bun-native WebSockets for AniParty

Branch `feat/bun-websockets`, chained on `feat/aniparty-ui` (PR #319); rebase on `master` once #319 merges. Delivery: `feature-branch-chain`, one PR, work-unit commits; each high-risk unit in its own commit. Test runner: Vitest (`bun run test`), Playwright (`bun run test:e2e`).

## Specs

- **S1** — "actualicemos a la version 1.5 que es mas rapida y potente": every Bun pin moves from `1.4.5` to `1.5.0` (`Dockerfile:2`, `docker/scene-verifier/Dockerfile:4`, `.github/workflows/ci.yml:33`, `.github/workflows/ci.yml:125`, `.github/workflows/deploy.yml:522`). The full gate (`format → check → check:types → test → build`) and `bun run test:e2e` pass on Bun 1.5.0.
- **S2** — "tambien actualicemos las dependecias del proyecto": dependencies move to their latest versions. Patch/minor bumps in one commit; each major (ioredis 6, Sentry 11 set, nodemailer 11, vitest/coverage-v8 5, zxcvbn-ts 4, dotenv 18, prettier-plugin-astro 1, prettier-plugin-tailwindcss 0.8) in its own commit so it can be reverted alone. Pinned packages (astro, better-auth, …) are raised in `package.json`; `better-auth` moves together with the `auth:*` scripts. Gate + E2E pass. A major that cannot be adopted without broad rewrites is left out and reported (assumption: allowed).
- **S3** — "Usemos el web sockets de bun": AniParty's server-to-client stream uses Bun-native WebSockets (`Bun.serve` `websocket` handler + `server.upgrade`) instead of SSE. Architecture chosen by the user: option A — Astro `@astrojs/node` in `middleware` mode behind a custom `Bun.serve` entrypoint in the same container; `/api/party-rooms/:code/ws` upgrades after the same auth/membership checks as `events.ts`; cross-container fan-out stays on Dragonfly pub/sub (`src/domains/party/events/hub.ts`).
- **S4** — The custom server keeps existing behavior: every non-WS request goes to the Astro handler unchanged (middleware, static `dist/client`, Server-Timing, Cache-Control, `/api/health/readiness`, CSRF). E2E passes unchanged.
- **S5** — The client uses a reconnecting WebSocket (backoff; app-level ping every 30–50 s for Cloudflare's ~100 s idle cut; server closes with 1012 on shutdown and the client reconnects; snapshot on connect resyncs). SSE (`GET /api/party-rooms/:code/events`) stays as fallback until WS reaches parity (assumption: removal is a later decision).

## Tasks

- [x] T1 — S1 — delegated (writer) — Bun 1.5 pins + gate (E2E pending: stack was down) — commit: a7fc929d
- [x] T2 — S2 — delegated (writer, after T1) — dependency updates, majors split — commits: 720a67ea (patch/minor), 26e07324 (ioredis 6), a70d6dd2 (Sentry 11 + @sentry/bun), 34805a0d (nodemailer 11), 8eb04323 (vitest 5), d33ba28a (zxcvbn-ts 4), 198fcb94 (dotenv 18), af6874a8 (prettier plugins)
- [x] T3 — S3,S4 — delegated (writer, after T2) — `Bun.serve` entrypoint via custom adapter serverEntrypoint (`createApp().render`), parity diff 23 routes — commits: baaaefd2 (e2e fixture fix for zxcvbn 4), 27d54ca9
- [x] T4 — S3,S5 — delegated (writer, after T3) — WS endpoint (204 + one-time `x-ws-ticket`, then `server.upgrade`), reconnecting client, SSE fallback, tests — commits: 9d40500c, cc2a7e87, 56298714
- [x] T5 — S1–S5 — independent verifier (high risk: items 3, 4, 5) — verdict PASS all, 0 blockers; advisory fix commit: 7728f759 (Sentry `cookies: false`)

Route evidence: T1/T2 touch delivery and dependencies (high-risk item 5); T3/T4 replace the HTTP server and add concurrency (items 3, 4, 5). Units are serialized because T1–T3 share `Dockerfile`, `package.json` and `bun.lock`.

## Log

- **L1** (2026-12-23) — "Usemos el web sockets de bun pero actualicemos a la version 1.5 que es mas rapida y potente y tambien actualicemos las dependecias del proyecto esto en otra rama encadenada"
- **L2** (2026-12-23) — Research: Bun 1.5.0 released 2026-12-18 (repo pins 1.4.5). `@astrojs/node` standalone does not expose its server; Astro has no native WS. User picked option A ("A: Bun.serve propio").
- **L3** (2026-12-23) — T1/T2 done, rebased on master after PR #319 merge (package.json/bun.lock conflict resolved with the branch side + `bun install`). Gate green locally (check, check:types, test, build, client-budget 689963/766000, audit). Notes: ioredis 6 pinned `protocol: 2`; Sentry 11 needs `@sentry/bun` (Docker CMD `bun run --preload @sentry/bun/import`), `dataCollection` restrictive, build plugin debug IDs / release inject off; vitest 5 `clearMocks: false`. E2E + integration not yet run (stack was down) — run in T3.
- **L4** (2026-12-23) — T3/T4 done. Gate green: test 11761 pass, coverage 88.41/82.8/85.02/89.78, client-budget 690430, audit clean. Integration 388 pass / 2 fail (both fail on master locally: planner test on large DB, MinIO storage). E2E 138 pass / 1 fail (`e2e/ui/auth-pages.spec.ts:11`, flaky on master under parallel load). Parity diff: only cosmetic framing/content-type differences. Not exercised: `docker build`. Live WS probe: anon 401, plain GET 426, foreign origin refused, SIGTERM → 1012.
- **L5** (2026-12-23) — T5 independent verifier: S1–S5 PASS, no blockers. `docker build` + run OK (Bun entry with `--preload @sentry/bun/import`, readiness 200, `docker stop` → WS 1012, exit 0 in ~0.3 s). `idleTimeout: 255` keeps SSE/WS/HLS alive (40 s holds). WS: 401 anon, 403 non-member/foreign origin, 429 at #301, no cross-room leak, no hub handler leak after 150 cycles. Parity: multi Set-Cookie, 413/415, client IP, Server-Timing, Cache-Control identical. Advisory fixed: Sentry 11 `cookies: { deny }` still sent non-denied cookies → `cookies: false` (7728f759). Open advisories (accepted): cosmetic header differences; `closeAllSockets` does not wait for close-frame flush before exit. Push/PR: user decision.
