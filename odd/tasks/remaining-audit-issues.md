# Remaining Audit Issues (#166, #153, #147)

Branch: `fix/remaining-audit-issues` (from `master` `2ae68f2`, v0.21.2).
Closes remaining unfixed findings in `#166`, `#153`, and `#147` (issues `#165`, `#163`, `#157`, `#150` verified fixed and closed on GitHub).

## Specs

- **S1 (#166 High — session layer violation):** `src/pages/api/auth/session.ts` must not import `userRepository` directly; resolve `profileStatus` via `userService` (using `userProfileCache`).
- **S2 (#166 Medium — cross-domain imports & layer inversion):**
  - `src/domains/anime/services/anime-media/service.ts` consumes `@media/services/get-anime-media` instead of `@media/repositories/anime-media`.
  - `src/domains/user/services/profile-image/service.ts` consumes `@people/services` instead of `@people/repositories/character-profile`.
  - `src/shared/layouts/base-layout.astro` consumes `META_CONTENT_SECURITY_POLICY` from `@config/security-headers` (no `@shared -> @middleware` inversion); `biome.json` restricts `@middleware` / `@middleware/*` in `src/shared/**` and `src/lib/**`.
- **S3 (#147 Low — auth session & logout contract):**
  - Align `sessionResponseSchema` (`src/domains/auth/schemas/session-schema.ts`) and `GET /api/auth/session` unauthenticated response (`data: null` vs `{ user: null, session: null }`) consistently with JSDoc and callers.
  - `POST /api/auth/logout` returns `401 AUTH_REQUIRED` when called without an active session cookie, matching `logout.ts` JSDoc.
- **S4 (#153 High — cache validation & response schema):**
  - `withCache` and `withStaleCache` (`src/lib/cache/cache-store.ts`) support optional `schema` validation so invalid payloads are never persisted to Redis and invalid cached entries are treated as misses; wire `schema` in `userService.getUserProfile` and cache tests.
  - `createApiResponseSchema` (`src/shared/schemas/api-schema.ts`) rejects `{ data: null, status: 200 }` when `dataSchema` itself is not nullable, while continuing to allow `data: null` on error statuses (`>= 400`) or explicitly nullable `dataSchema`.

## Tasks

- [x] **T1** (S1, S3) — Fix `GET /api/auth/session` (`userService` profile status + schema alignment) and `POST /api/auth/logout` (401 without session) with TDD. Route: inline. Commit: `7f0c8e3`.
- [x] **T2** (S2) — Remove cross-domain repository imports (`anime-media`, `profile-image`), invert CSP policy to `@config/security-headers`, and tighten `biome.json` restrictions with TDD. Route: inline. Commit: `13502b9`.
- [x] **T3** (S4) — Add `schema` validation to `withCache` / `withStaleCache` and refine `createApiResponseSchema` against `{ data: null, status: 200 }` with TDD. Route: inline. Commit: `8024702`.
- [x] **T4** (S1-S4) — Run full verification gate (`format`, `check`, `check:types`, `test`, `build`) and commit work-unit slices. Route: inline. Commit: `8024702`, `7f0c8e3`, `13502b9`.

## Log

- **L1:** User request: "Listo vamos a asolucionar los 7 issus que quedaron constatados pero antes identifica si ya se solucionaron en la ultima version" → followed by "si hzalo".
- **L2:** Verified all 7 open issues against `v0.21.2` (`2ae68f2`). Closed `#165`, `#163`, `#157`, `#150` on GitHub as fully resolved. Remaining items tracked in T1–T3.
- **L3:** Implemented T1–T3 and verified full gate (`format`, `check`, `check:types`, `test` 223 files / 1442 passed, `build` complete). Committed in 3 work-unit slices (`8024702`, `7f0c8e3`, `13502b9`) on `fix/remaining-audit-issues`.
