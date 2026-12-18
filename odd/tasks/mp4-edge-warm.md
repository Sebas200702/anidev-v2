# MP4 edge warming: first viewer direct, later viewers from Cloudflare

Branch: `feat/mp4-edge-warm` (worktree `~/Projects/anidev-v2-playback-prefs`, off `origin/master` 0c1390aa). Delivery: ask-on-risk. Tests: `bun run test` (vitest), `bun run check` (biome), `bun run build`.

## Specs

User request (verbatim): "no se puede hacer que el primer usuario vaya directo al vps y cloufare lo empiece a cachear por detras miestras que el primer usuario sigue al vps directo luego los demas puenden visualizarlo una vez se cachee completo" → approved with "si" (plan: two URL variants, warm flag in Dragonfly, Tiered Cache).

Context (prod, 2026-12-18): Cloudflare cache rule 4 caches `/api/stream/*`; on a range MISS the edge fetches the whole mp4 (~180 MB) before serving a mid-file range (>25 s). Rule 5 "Bypass progressive streams" (last) bypasses `/api/stream/*` paths that contain none of `/seg/ /pl/ /vtt/ /sb/ /sp/`, so direct mp4 URLs go to origin (mid-file range ~1 s). Smart Tiered Cache is active. Stream URLs are `/api/stream/{sourceId}/{expiry}/{hmac}[/{kind}/{blob}]`, expiry bucketed by `STREAM_EXPIRY_WINDOW_SECONDS` (21 600).

- S1: An mp4 (progressive, `format: 'mp4'`) source has two signed URL variants: the current direct URL (bypassed at the edge, unchanged) and a cacheable variant `/api/stream/{sourceId}/{expiry}/{hmac}/full`, signed so it cannot be forged from the direct URL and whose cache key stays stable for a long window (e.g. 7-day aligned expiry for the `full` variant only). The `full` variant answers the whole object (`200`, public media `Cache-Control`); it never returns a public partial.
- S2: When the playback endpoint returns an mp4 source that is not marked warm, it starts (fire-and-forget, never throws, never delays the response) a background warm: the server GETs the `full` URL through the public site origin (Cloudflare, not the internal origin), reads the body to the end discarding it, and on a complete `200` marks `{sourceId, fullExpiry}` warm in Dragonfly until that expiry. Dedupe across instances (lock key with TTL), cap concurrent warms per process (e.g. 2), bounded total time (e.g. 10 min), abort on failure without marking warm. HLS and other kinds are untouched.
- S3: The playback endpoint returns the `full` URL for an mp4 source that is marked warm, and the direct URL otherwise. The first viewer therefore streams from origin while the edge fills; later viewers in the window get the edge copy.
- S4: Everything else (HLS, subtitles, storyboards, signature checks, SSRF/host policy, failover) keeps its current behaviour.

Infra (parent, not code): cache rule 5 expression gains `and not http.request.uri.path contains "/full"` so the `full` variant stays under rule 4.

## Tasks

- T1 [S1-S4]: delegated writer (context reason: unfamiliar streaming service), Risk: item 5 (CDN delivery) + item 2 (signed URL variant) — independent verifier after checks.
- T2 [infra]: parent updates Cloudflare rule 5 and verifies `cf-cache-status` after deploy.

## Log

- L1 (2026-12-18): "no se puede hacer que el primer usuario vaya directo al vps y cloufare lo empiece a cachear por detras miestras que el primer usuario sigue al vps directo luego los demas puenden visualizarlo una vez se cachee completo"
- L3 (2026-12-18): T1 done (writer). Verifier APPROVE, S1-S4 PASS; `bun run test` 9038 pass, check exit 0, build ok. T2 done: rule 5 now excludes `/full`; APP_BASE_URL in prod = https://anidev.app (CDN-fronted). Follow-ups (non-blocking): require video content-type before marking warm; parallelize isWarm reads; optionally check cf-cache-status on warm.
- L2 (2026-12-18): "si" — approval of the two-URL + warm flag + Tiered Cache plan. Tiered Cache found already active (Smart Tiered Cache).
