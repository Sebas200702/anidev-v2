# Crowd scene contribution API (S29, server side)

Browsers hash frames of the episode they are playing and upload the hashes;
a verifier script spot-checks them before anything reaches `scene_frame`.
No login. Local only until explicitly deployed.

## Flags

- `SCENE_CROWD_ENABLED` (default `false`) and `SCENE_CROWD_SECRET` (>= 32
  chars). The feature is on only when both are set; otherwise sessions answer
  `token: null` and batches `401`.

## `POST /api/scene/contribute/session`

Body `{ animeId, episode, sourceId, durationMs, device?: 'fine' | 'coarse' }`
→ `200 { data: { token, wanted: [{ startMs, endMs }], fps, expiresAt } }`.

- `wanted` = `[0, durationMs)` minus `scene_coverage.covered`.
- `token: null`, `wanted: []`, `expiresAt: null` when: feature off, IP flagged,
  the episode has non-crowd `scene_frame` rows, or coverage spans everything.
- `fps` 3 (1.5 when `device: 'coarse'`).
- Body limits: `animeId` <= 2147483647, `episode` <= 10000, `durationMs` <= 6 h,
  `sourceId` must match `^\d{1,10}\.[a-z0-9-]{1,32}\.(sub|dub)$` (e.g.
  `168760.sun.sub`); anything else is `400`. The verifier uses `sourceId`
  to pick the source, so it must stay a known format.
- Token: `base64url(JSON {a, e, s, ip, exp, n}) + "." + base64url(HMAC-SHA256)`;
  `ip` is the keyed hash of the client IP (never the raw IP), `exp` 6 h
  (epoch ms), `n` random nonce.

## `POST /api/scene/contribute/batch`

Body `{ token, startMs, endMs, frames: [{ t, p, d }] }`; `p`/`d` are 16
lowercase hex chars, `t` strictly ascending ms inside `[startMs, endMs]`,
span <= 300 000 ms, 1..1 000 frames, <= `floor(3.2 * span / 1000) + 1`
frames, body <= 256 KiB (read through the bounded reader, so a chunked body
without `Content-Length` is capped too).

| Status                           | When                                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 202 `{ data: { queued: true } }` | queued                                                                                                                               |
| 400                              | any body rule above, bad JSON                                                                                                        |
| 413                              | body over 256 KiB                                                                                                                    |
| 401                              | feature off, bad/expired token, IP mismatch, flagged IP                                                                              |
| 409                              | range intersects coverage / episode indexed, token already used for that `startMs`, or that minute of the episode is already pending |
| 429                              | `rl:scene-batch:<ip>`, or > 30 queued entries per IP hash per 6 h                                                                    |
| 503                              | queue write failed; single-use, pending and counter keys are released                                                                |

Both routes answer `Cache-Control: no-store` and are public (no session).
`navigator.sendBeacon(url, new Blob([json], { type: 'application/json' }))`
works: Astro's `checkOrigin` only rejects cross-site form content types.

## State

- Queue: Dragonfly list `scene:crowd:queue:v1`, `LPUSH` + `LTRIM 0 499`
  (overflow drops the oldest; 500 entries x <= ~64 KB keeps the worst case
  near 32 MB). Entry `{ animeId, episode, sourceId, startMs,
  endMs, frames, ipHash, receivedAt }`.
- Single use: `scene:crowd:used:v1:<nonce>:<startMs>` `SET NX EX <token ttl>`.
- Pending: `scene:crowd:pending:v1:<animeId>:<episode>:<floor(startMs/60000)>`
  `SET NX EX <token ttl>`: a minute of an episode is queued once while pending
  (the verifier should `DEL` it when done).
- Per-IP cap: `scene:crowd:ipq:v1:<ipHash>` `INCR`, 6 h TTL, max 30.
- Flag: `scene:crowd:flag:v1:<ipHash>` TTL 24 h (`flagIpHash`).
- These are operational keys, not cached payloads: `v1` is literal and they
  are not in `CACHE_VERSIONS`.
- Table `scene_coverage (anime_id, episode, covered int4multirange,
  updated_at)`, PK `(anime_id, episode)`; `sceneCoverageRepository.unionRange`
  merges a verified range.
- Rate limits: `rl:scene-session:<ip>` 30/min, `rl:scene-batch:<ip>` 20/min.

The client IP comes from `cf-connecting-ip` / `x-forwarded-for` like every
other route (project-wide trust); a spoofable header weakens the IP binding
and per-IP caps only as much as it does elsewhere.

## Verifier (`scripts/scene-index/crowd-verify.ts`)

`bun scripts/scene-index/crowd-verify.ts [--once] [--k 5] [--min-match 3]`
(env of the app: `DATABASE_URL`, `REDIS_URL`, `SCENE_APP_URL`).

- Pops `scene:crowd:queue:v1` (`RPOP`, oldest first; blocking `BRPOP` without
  `--once`). Entries are parsed with the server schema; an invalid entry is
  dropped without flagging.
- Decodes k random claimed frame times of the SAME `sourceId` (resolved by
  exact id through the playback API) with the indexer pipeline and compares
  each with the minimum combined pHash+dHash distance over the claimed frames
  within +-1 s. Accepts at >= `min(min-match, k)` matches within
  `SCENE_MAX_DISTANCE` (12).
- Accepted: frames pass the shared-frame filter (another anime within radius
  4, computed in Postgres through the band indexes) and a hash-based
  low-information filter (the batch carries no pixels, so no Color Layout
  flatness), then insert into `scene_frame` (`source = 'crowd:<provider>'`,
  `segment` null, `ON CONFLICT DO NOTHING`) and `unionRange` into
  `scene_coverage`.
- Rejected: `flagIpHash(ipHash)`.
- Our failures (unresolvable source, network, decode, database) requeue once
  (`attempts` counter) and then drop; they never flag an IP.
- A finished batch (accepted, rejected, finally dropped) deletes its
  `scene:crowd:pending:v1:<anime>:<episode>:<minute>` key and decrements
  `scene:crowd:ipq:v1:<ipHash>`; a requeued batch keeps both.
- One log line per batch: outcome, matches, bytes, ms, anime/episode/range.
