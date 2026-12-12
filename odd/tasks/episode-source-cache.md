# Episode sources on a 24h cache instead of DB rows

Replace `episode_source`/`episode_subtitle` persistence with an on-demand resolve cached in Dragonfly (TTL 24h).
Branch: feat/episode-source-cache (anidev) + scraper worktree anime-scraper-v2-ep-guard. Delivery: ask-on-risk. Runner: vitest (anidev), bun test (scraper).

## Specs

- **S1** — "eliminar el guardado en db si hacemos que funcione mas rapido guardando en cache asi resolvemos mas rapido y no hay que invalidar info a mano sino cada dia cambia". Sources and subtitles live in Dragonfly with a 24h TTL; nothing is persisted in `episode_source`/`episode_subtitle`.
- **S2** — Scraper `POST /v1/resolve` returns the sources and subtitles in its response (also `mode: 'first'` partial results with `complete`/`pendingProviders`) and stops writing `episode_source`/`episode_subtitle`.
- **S3** — Source reference is the composite `(episodeId, provider, audio)` instead of `episode_source.id`; signed stream URLs, `POST /api/stream/failures` and Redis failure keys use it. Subtitles anchor to the primary source reference. Existing signed URLs stop working at cutover (user confirmed).
- **S4** — Cache miss or Dragonfly outage resolves directly against the scraper and serves without storing (assumption: playback must not depend on Redis being up).
- **S5** — After cutover, drop the `episode_source`/`episode_subtitle` tables (local migration only; prod is the maintainer's manual step) and the promote scripts that write them.

## Tasks

- [x] T1 (S2) scraper: `/v1/resolve` returns sources+subtitles, no DB write — route: inline — commit: 4a9e926 (scraper, branch feat/resolve-returns-sources); parser fix 7e88bc1
- [ ] T2 (S1,S3,S4) anidev: source cache unit + composite ref in signer/stream/failures — route: inline — commit: pending
- [ ] T3 (S1,S4) anidev: `getEpisodePlayback`/`getEpisode`/pending flow read from cache — route: inline — commit: pending
- [ ] T4 (S5) remove tables, repositories, promote scripts, dead tests — route: inline — commit: pending

## Log

- **L1** (2026-12-12) — "bueno vamos a eliminar el guardado en db si hacemos que funcione mas rapido guardando en cache asi resolvemos mas rapido y no hay que invalidar info a mano sino cada dia cambia"; then "no has el refactor"; then "has el fix" (confirming the design in the assistant's last message).
- **L2** — Exploration: readers `streaming/repositories/episode-source/repository.ts:49,94,130`; writers scraper `video-providers/promote.ts:220-282`, `miruro-promote.ts:264`, `promotion.ts:186-205`; failures are Redis-only; id referenced softly by signer, failures route, `source-health/keys.ts`.
- **L3** — Risk: items 1 (deleting stored data), 2 (signed URLs), 3 (contract between repos). Each task its own commit; verifier after T2.
- **L4** — T1 done. Design refinement: `first` mode answers before slow providers settle, and with no DB their sources need a home. The scraper handle now exposes `current()` (live snapshot) and a resolved handle stays joinable 30 s, so anidev's retry reads the updated list. Empty results stay governed by the negative cache. RED: 3 new tests failed; GREEN: scraper suite 1353 pass (one intermittent image-proxy test passes alone). `check` clean on touched files. Mistake corrected: a repo-wide `biome --write` reformatted 164 unrelated files; all reverted before committing.
- **L5** — Next: T2 (anidev cache unit + composite source ref in signer/stream/failures), then verifier (risk items 2, 3).
