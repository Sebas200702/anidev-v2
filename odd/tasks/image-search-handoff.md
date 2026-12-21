# Image search — handoff: how to continue on another machine

Snapshot taken 2026-12-15. Branch `feat/image-search-cascade`. Feature spec, tasks
and log: `odd/tasks/image-search.md` (read it through `## Log` before any change).

## 1. Get the code

```bash
git fetch origin
git switch feat/image-search-cascade
bun install
cp .env.local.example .env   # or copy your existing .env; fill every var in src/config/env.ts
```

Image-search env vars (see `.env.example`): `GEMINI_API_KEY` (Vision LLM layer),
`TRACE_MOE_API_KEY` (optional; without it the keyless quota applies and returns
`402` once the monthly quota is spent), `IMAGE_SEARCH_BUDGET_MS`.

## 2. Restore the database (PostgreSQL 18)

The dump is **not** in git. File: `anidev-dump-2026-12-15.dump` (~160 MB,
custom format, PostgreSQL 18.7), copied by hand from the old machine.

```bash
sha256sum anidev-dump-2026-12-15.dump
# expect 650346e122c96ef38ae6770c13be4ee851f0d710e1ba34553c89ae606f4ea261

docker compose up -d            # Postgres 18 + Dragonfly (+ Rustrak)
docker compose cp anidev-dump-2026-12-15.dump postgres:/tmp/d.dump
docker compose exec postgres pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner -j4 /tmp/d.dump
bun run db:migrate              # no-op if the dump already has 0036-0039
```

Use the compose service name shown by `docker compose ps` if it is not `postgres`.
`pg_restore` must be version 18 (use the one inside the container).

State in the dump:

| Item                           | Value                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------ |
| `anime_media` rows             | 524 304                                                                                    |
| `anime_media_hash` ok / failed | 512 648 / 519                                                                              |
| still without a hash row       | 11 137 (MAL 4 842, TheTVDB 3 504, AniList 2 120, TMDB 304, minor hosts 367)                |
| `image_search_learned_hash`    | 0 rows                                                                                     |
| Drizzle migrations applied     | 40 (includes 0036-0039; 0038/0039 are this feature's migrations, after master's 0036/0037) |

## 3. Finish the hash backfill

Resumable and idempotent (keyset pagination; rows already hashed are skipped).

```bash
# everything remaining
bun scripts/backfill-media-hashes.ts
# or one process per host, in parallel (fastest; each host has its own limits)
bun scripts/backfill-media-hashes.ts --host cdn.myanimelist.net
bun scripts/backfill-media-hashes.ts --host artworks.thetvdb.com
bun scripts/backfill-media-hashes.ts --host s4.anilist.co
bun scripts/backfill-media-hashes.ts --host image.tmdb.org
# retry previous failures
bun scripts/backfill-media-hashes.ts --retry-failed
```

Flags: media types as args, `--limit N`, `--retry-failed`, repeatable `--host`,
`--other-hosts`, `--include-adult` (also hash adult anime; default skips
them, search filters `NOT is_adult` at query time in every lookup),
`--original` (disable reduced TMDB `w500` / TheTVDB `_t`
variants). Env: `CONCURRENCY` (default 64). Proxies are not needed: no `429`
was seen. Measured speed: ~86 img/s across hosts.

Minor hosts (wikimedia, backblaze) mostly fail with dead links; leave them.

## 4. Verify the checkout

```bash
bun run check && bun run check:types && bun run test
RUN_DB_TESTS=1 bun x vitest run src/domains/search/__tests__/repositories
bun run dev   # then try POST /api/search/image from the search bar's image button
```

## 5. Re-run the measurements

```bash
# threshold calibration on the full index (report: docs/research/image-hash-calibration.md)
bun scripts/image-hash-calibration.ts
# per-layer baseline (report: docs/research/image-search-baseline.md)
bun scripts/image-search-baseline.ts --set <eval dir> --no-llm
bun scripts/image-search-baseline.ts --set <eval dir>
```

The 200-image eval set lived in `/tmp/gemeval.BU4e` on the old machine
(`img/<i>.jpg` + `sample.json` with `{i, kind, truth: mal_id, file}`); copy it
over if you want the same set. The baseline never writes learned memory and
bypasses the result cache. trace.moe will show `402` until a key or a new
monthly quota exists, so measure it separately.

## 6. Open work, in order

1. **T14** — re-run calibration on the full index; confirm `pHash ≤ 8, dHash ≤ 10`.
2. **Baseline** — full 200-image run; per-layer resolution, accuracy, latency, Gemini calls.
3. **S11 anti-abuse** — per-user/IP limits on `POST /api/search/image` (today only the general 60/min bucket), circuit breaker on trace.moe `402`/`429`.
4. **trace.moe hybrid** — browser calls `api.trace.moe` with the user's own quota and posts the raw response to the server for analytics; unverified responses are suggestions only and never written to learned memory.
5. **Own scene index (trace.moe-api is MIT)** — pilot: index the top-10 anime fully + ~40 distractor anime (2–3 episodes) from 360p video on the desktop PC; ~200 positive + ~100 negative screenshot queries; baseline = trace.moe's Color Layout descriptor and sampling, then tune one setting at a time (fps, scene-change sampling, Color Layout vs pHash, thresholds, query trim); validate at 100 anime before scaling to 500. Only fingerprints go to the server (~0.5 GB for 500 anime); uploading to production needs explicit approval.
6. Later: model benchmark (WD Tagger, SigLIP 2, DINOv3), season corrector, `service.ts` split (151 lines, limit 150).

Open security advisories (not blockers): one person with two accounts reaches the
2-user correction quorum alone; write-back flooding is bounded by the 200 000
automatic-row cap until S11 lands.
