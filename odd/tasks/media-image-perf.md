# media-image-perf

Objective: make `/media` image optimization cheaper on the 2 CPU / 2 GiB VPS (option A of the 2026-12-14 diagnosis).
Branch: `feat/media-image-perf` (worktree `../anidev-v2-media-perf`). Delivery: ask-on-risk. Test runner: Vitest (`bun run test`).

## Specs

- S1 (A1) "Mover la caché a una carpeta configurable con un volumen persistente en Dokploy, para que sobreviva los deploys."
  Code side: the optimized disk cache directory comes from an optional env var `MEDIA_CACHE_DIR` (default stays `tmpdir()/anidev-optimized`), and the byte budget from optional `MEDIA_CACHE_BUDGET_MB` (default 512). Writes stay atomic (temp + rename) because Dokploy deploys `start-first`: two containers share the volume for a few seconds. Dokploy volume mount itself is a separate, user-confirmed ops step.
- S2 (A2) "Llevar la cuenta del tamaño de la caché en memoria y limpiar en segundo plano de vez en cuando, en lugar de recorrer la carpeta en cada guardado. Así la respuesta ya no espera la limpieza."
- S3 (A3) "Agrupar peticiones: si una imagen ya se está procesando, las demás peticiones de esa misma imagen esperan ese mismo resultado."
- S4 (A5) "Bajar el `srcset` de 9 a unos 4 o 5 anchos." Superseded by L9: 7 widths `[160, 320, 480, 640, 960, 1280, 1920]` (all in `OPTIMIZE_WIDTH_BUCKETS`).
- S5 (A6) "Si la fila está muy larga, servir el original sin optimizar (un JPG de MAL, sin gastar CPU) en vez de hacer esperar al usuario, y sin guardarlo en caché."
  Assumption: a degraded (unoptimized) response must not be edge-cached for a year; it uses the short placeholder `Cache-Control`.

## Tasks

- T1 — S1, S2, S4 — delegated (writer reason: parallel unit, disjoint surface) — disk-store env dir/budget, in-memory size accounting + background eviction, srcset widths — done 24d178ff
- T2 — S3, S5 — delegated (writer reason: parallel unit, disjoint surface) — single-flight per cache key, non-blocking cache write, queue-overflow raw fallback — done 5d0493e2
- T3 — S1 — ops — Dokploy volume mount at `/var/cache/anidev-media` — blocked: Dokploy MCP has no mounts endpoint (see L5)
- T4 — S1 — delegated after T1 — Dockerfile: `mkdir -p /var/cache/anidev-media && chown astro`, `ENV MEDIA_CACHE_DIR=/var/cache/anidev-media` — done 24d178ff

## Log

- L1 (2026-12-14) user: "Listo implementalo" — in reply to: "¿Empiezo con A1, A2, A3, A5 y A6? El volumen de A1 hay que crearlo en Dokploy. ¿Lo creo yo con el MCP, o prefieres crearlo tú?"
- L2 evidence: Cloudflare proxied + cache rule `/media/*` already active (MISS then HIT verified) → option B done. Dokploy app `anidev-app-nbk9u2`: cpuLimit 2 CPU, memoryLimit 2 GiB, `mounts: []`, update order `start-first`.
- L4 (2026-12-14) user: "hazlo tú con el MCP" (for the Dokploy volume).
- L5 evidence: the Dokploy MCP exposes no `mounts.*` tool; `application-update` takes no mounts; app `env` reads back `[REDACTED]`, so `saveEnvironment` would overwrite every secret. Runtime image runs as `USER astro` (Dockerfile:46): a fresh named volume on a path missing from the image is root-owned and unwritable. Decision: the image pre-creates `/var/cache/anidev-media` owned by `astro` and sets `ENV MEDIA_CACHE_DIR` itself (Docker seeds an empty named volume with the image dir's ownership), so production needs no env edit — only the volume mount.
- L6 verification: independent verifier on 532c2b10..5d0493e2 — no blockers, S1–S5 met. `bun run check` exit 0, `check:types` exit 0, full `bun run test` 6529 passed / 207 skipped, media suite 5x green. Advisories: waiters inherit the leader's 429 (in-flight window only); byte total drifts during eviction and self-corrects on rescan; orphan `.tmp`/`.meta` files are not swept; cache write errors no longer fail the request. Parent spot check: media/cache/route tests 331 passed.
- L7 next: user adds Dokploy Volume Mount `anidev-media-cache` at `/var/cache/anidev-media` (MCP has no mounts endpoint); push/PR is a human decision.
- L3 route decision: T1 and T2 run as parallel writers (disjoint edit surfaces). Concurrency (Risk item 4) → independent verifier after both.
- L8 review fixes (PR #247 independent review, one batch): (1) a rate-limited leader no longer fails its coalesced waiters: a waiter that sees `RateLimitedError` retries once through `singleFlight`, is charged its own budget and may lead; the leader still gets its 429 and other leader errors still propagate (S3). (2) the eviction scan (`scanEntries`) reclaims `.tmp` files and bytes-less `.meta` sidecars older than `DISK_ORPHAN_MAX_AGE_MS` (10 min; fresh ones and valid pairs kept) (S1, S2). (3) an unwritable `MEDIA_CACHE_DIR` (EACCES/EPERM/EROFS/ENOENT/ENOTDIR) warns once and skips writes for `DISK_WRITE_BACKOFF_MS` (60 s); responses still served (S1). srcset widths untouched (S4 pending user decision). Risk: item 4 (async ordering in the flight retry).
- L9 (2026-12-14) user: "usa 7 anchos" — review found cards (`mediaWidthsUpTo(480)` gave `[160, 320]`, upscaled at DPR 2) and 1280 banner slots (nothing between 960 and 1920) lost sharpness with 5 widths. `MEDIA_SRCSET_WIDTHS` is now `[160, 320, 480, 640, 960, 1280, 1920]`. Risk: none.
