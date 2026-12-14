# prod-latency

Objective: cut production latency and origin load. Measured: the app answers `/api/health` in 3-11ms inside the container and 21-100ms via Traefik, but 280-900ms (spikes of 8s) through Cloudflare (MIA edge to the Europe origin). Cloudflare cache hit rate is 1.47%.
Branch: `perf/prod-latency`. Delivery: ask-on-risk. Runner: Vitest (`bunx vitest run <files>`).

## Specs

- **S1** Edge-cache public catalog HTML for anonymous visitors. Scope: GET, no `session_token`/`session_data` cookie, `text/html` 200, catalog routes only (home, anime, character, staff, studio, magazine, artist, music, search). A route that already set `Cache-Control` (e.g. anime tab `private, no-store` for a user) keeps it. Responses with `Set-Cookie` get `no-store`. Manga detail and tab pages are included; chapter pages and requests carrying the `manga-language` cookie are excluded. Authenticated requests are never public.
- **S2** Home `/` edge TTL: user decision, verbatim answer "mas tiempo 10 o 15 minutos". Use `s-maxage=600` + `stale-while-revalidate=300`, so all anonymous visitors share one random layout for 10-15 min. Other catalog pages use the `LONG` profile (edge 1 h), per the user's request.
- **S3** Make `/api/stream` segments edge-cacheable. The user chose "Cachear segmentos (Recomendado)". Quantize the signed expiry so every viewer of a source minted in the same window gets identical URLs. Send public `Cache-Control` on segment/vtt/mp4 responses (immutable content) and a short public TTL on playlists. Signature validation at the origin stays unchanged, and no host allow-list or SSRF guard is weakened.
- **S4** Reduce home SSR time (490-825ms in the container). Remove avoidable sequential awaits (spotlight then banner, retry loops) and raise the Dragonfly hit rate of the random-keyed pools without changing what the home shows.
- **S5** Zero-downtime deploys. Ops-only: Dokploy Swarm Update Config `Order: start-first`, `FailureAction: rollback`. The user applies it; no repo change.

## Tasks

| ID  | Specs  | Route                                                         | Status                    | Commit                |
| --- | ------ | ------------------------------------------------------------- | ------------------------- | --------------------- |
| T1  | S1, S2 | delegated writer A (parallel with T2)                         | done, verified            | 157f9a44 + search fix |
| T2  | S3     | delegated writer B (parallel with T1)                         | done, verified            | 89da8a0b              |
| T3  | S4     | delegated writer (after T1 or T2 frees a slot; max 2 writers) | done (no RED observed)    | 67b4eb18              |
| T4  | S5     | ops instructions to the user                                  | done (instructions given) | n/a                   |

Risk: T1 is item 2 (a wrongly cached personalized page leaks user data). T2 is item 2 (stream signing). Both get an independent verifier.

## Log

- **L1** (2026-12-14, user): "vamos con los 4 en paralelo y tambien voy a evaluar ampliar el vps o me descartas eso con el uso actual"
- **L2** Plan items: (1) cache anonymous public HTML at the edge, (2) take video off the VPS, (3) start-first deploys, (4) optimize the home render.
- **L3** Exploration: CSP has no nonce, the header is identical for anonymous visitors, and the middleware sets no cookies for anonymous requests. Direct-to-CDN video is infeasible because providers require a Referer/Origin. Stream URLs differ per mint (`expiry = now + 86400`).
- **L4** User answers: home TTL "mas tiempo 10 o 15 minutos"; video "Cachear segmentos (Recomendado)".
- **L5** VPS upsize discouraged: CPU 72-92% idle and 4.5G RAM free. The bottleneck is geography; relocating to a US region is the alternative, to evaluate after S1/S3.
- **L6** T1/T2/T3 implemented and committed (157f9a44, 89da8a0b, 67b4eb18). T2: 206 partials stay no-store, so mp4 Range playback is not edge-cached. T3: tests written after the code (no RED observed); pool TTL raised Medium→Long. Gate and independent verifier launched.
- **L7** (2026-12-14, user): "no hay usuarios en la app" → the ~75k req/day spike is not human traffic; likely crawlers/bots hitting uncached SSR pages.
- **L8** Verifier: no blockers. Fixed: /search excluded from HTML cache (execution counter). Accepted: stream segment edge copies may outlive URL signature by up to 24h (public upstream bytes; HMAC guards origin bandwidth, not secrecy); x-request-id replayed on edge hits; feature picks still wait for carousel ids (real exclusion dependency).
- **L9** (2026-12-14, user): "coloquemosle mas tiempo 1 hora o algo asi la informacion no tiende a cambiar mucho y porque el detalle de manga no colocale tambien" / "incluye manga tambien en el ahe de 1 hora" → catalog HTML uses LONG (edge 1 h); manga detail/tabs cached except chapters and requests with the manga-language cookie.
