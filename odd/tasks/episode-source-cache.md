# Episode sources on a 24h cache instead of DB rows

Replace `episode_source`/`episode_subtitle` persistence with an on-demand resolve cached in Dragonfly (TTL 24h).
Branch: feat/episode-source-cache (anidev) + scraper worktree anime-scraper-v2-ep-guard. Delivery: ask-on-risk. Runner: vitest (anidev), bun test (scraper).

## Specs

- **S1** — "eliminar el guardado en db si hacemos que funcione mas rapido guardando en cache asi resolvemos mas rapido y no hay que invalidar info a mano sino cada dia cambia". Sources and subtitles live in Dragonfly with a 24h TTL; nothing is persisted in `episode_source`/`episode_subtitle`.
- **S2** — Scraper `POST /v1/resolve` returns the sources and subtitles in its response (also `mode: 'first'` partial results with `complete`/`pendingProviders`) and stops writing `episode_source`/`episode_subtitle`.
- **S3** — Source reference is the composite `(episodeId, provider, audio)` instead of `episode_source.id`; signed stream URLs, `POST /api/stream/failures` and Redis failure keys use it. Subtitles anchor to the primary source reference. Existing signed URLs stop working at cutover (user confirmed).
- **S4** — Cache miss or Dragonfly outage resolves directly against the scraper (assumption: playback must not depend on Redis being up). Refined in T2: a just-resolved entry is also kept 120 s in process memory (max 200) so a Redis outage does not stop playback; the verifier flagged this deviation from "without storing" as acceptable.
- **S5** — After cutover, drop the `episode_source`/`episode_subtitle` tables (local migration only; prod is the maintainer's manual step) and the promote scripts that write them.

## Tasks

- [x] T1 (S2) scraper: `/v1/resolve` returns sources+subtitles, no DB write — route: inline — commit: 4a9e926 (scraper, branch feat/resolve-returns-sources); parser fix 7e88bc1
- [x] T2 (S1,S3,S4) anidev: source cache unit + composite ref in signer/stream/failures — route: inline (+2 delegated test-migration writers) — commit: 95a40ca1
- [x] T3 (S1,S4) anidev: `getEpisodePlayback`/`getEpisode`/pending flow read from cache — route: inline — commit: see git log (feat(streaming): recover and follow sources)
- [ ] T4 (S5) remove tables, repositories, promote scripts, dead tests — route: inline — commit: pending

## Log

- **L1** (2026-12-12) — "bueno vamos a eliminar el guardado en db si hacemos que funcione mas rapido guardando en cache asi resolvemos mas rapido y no hay que invalidar info a mano sino cada dia cambia"; then "no has el refactor"; then "has el fix" (confirming the design in the assistant's last message).
- **L2** — Exploration: readers `streaming/repositories/episode-source/repository.ts:49,94,130`; writers scraper `video-providers/promote.ts:220-282`, `miruro-promote.ts:264`, `promotion.ts:186-205`; failures are Redis-only; id referenced softly by signer, failures route, `source-health/keys.ts`.
- **L3** — Risk: items 1 (deleting stored data), 2 (signed URLs), 3 (contract between repos). Each task its own commit; verifier after T2.
- **L4** — T1 done. Design refinement: `first` mode answers before slow providers settle, and with no DB their sources need a home. The scraper handle now exposes `current()` (live snapshot) and a resolved handle stays joinable 30 s, so anidev's retry reads the updated list. Empty results stay governed by the negative cache. RED: 3 new tests failed; GREEN: scraper suite 1353 pass (one intermittent image-proxy test passes alone). `check` clean on touched files. Mistake corrected: a repo-wide `biome --write` reformatted 164 unrelated files; all reverted before committing.
- **L5** — Next: T2 (anidev cache unit + composite source ref in signer/stream/failures), then verifier (risk items 2, 3).
- **L6** — T2 verifier (independent, risk items 2 and 3): nothing exploitable in signature, failure report or Redis keys (16 forged-ref inputs rejected, HMAC over `ref|expiry` unambiguous). CONFIRMED medium: a partial resolve overwrote a complete 24h entry, so refs players held could 404. Fixed in T3 with `mergePartialIntoComplete` (union by ref, new link wins, remaining TTL kept via PTTL, 60 s when unknown). LOW fixed: Redis value of the wrong shape is now a miss (Zod `safeParse`). LOW left: leading-zero refs are distinct strings that never match (no cross-episode access).
- **L7** — T3: `sourceRefresher.poll` follows an in-flight scraper resolve without forcing; `loadManifestSourceRow`/`loadSubRequestSourceRow` re-resolve a ref whose entry fell out of the cache (joins in-flight, skips if attempted within the cooldown, needs `episodeCoordinatesRepository`); `getEpisode` no longer re-scrapes on every load when sources are cached (the stream proxy still refreshes a dead link on upstream failure); the polling endpoint asks the scraper only while `src-pending` is set (bounded 6 s). Trade-off to report: a link that expires before 24h costs the first viewer one upstream failure plus a refresh instead of a silent background refresh.
- **L8** — Left for T4: `refreshInBackground` + `claimRefreshCooldown` are now unused; `episode-media` repository still falls back to `episode_source`; tables in `src/lib/db/schemas/episode.ts`; stale comments saying `episode_source.id` (`errors/index.ts`, `streaming/service.ts`, `source-health/types.ts`, `providers/resolver.ts`, `constants.ts`).
