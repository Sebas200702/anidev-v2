# Music Player Resilience — Stale Chunks, On-Demand Sources & Video 503

Branch: `fix/music-player-resilience` (from `master`).
Fixes three production bugs reported while opening the music player.

## Specs

- **S1** — "al intentar abrir el reproductor de musica me occurrireon estos bugs... aqui esta el error de tipos un import dinamico que falla" (`GET /_astro/audio.*.js 404`, `GET /_astro/MusicSettings.*.js 404`, `TypeError: Failed to fetch dynamically imported module`) — recover automatically from stale post-deploy dynamic-import chunk errors with a single guarded reload (`vite:preloadError`, `unhandledrejection`, and `ShellErrorBoundary`), never looping.
- **S2** — "aveces el scrape on deman a animetheme no funciona" — deduplicate concurrent in-flight `musicSourceService.getSources(musicId)` resolves (singleflight) so `/api/music/:id/sources` and `/media/music/:id/audio|video` never fire duplicate scraper calls on cold cache.
- **S3** — "GET https://anidev.app/media/music/7138/video 503 (Service Unavailable) tambien muchas veces los videos devuelven 5003" — harden `media-fetch` streaming against `v.animethemes.moe` transient failures: retry handshake timeouts/network errors when client has not aborted, honor upstream `Retry-After` (capped) on `429`/`503`, and omit the spoofed MyAnimeList `Referer` on `animethemes.moe` hosts.
- **S4** — "y quita el boton de lista enlos player desktop cuando no esten en pantalla completa" — hide the queue/list button in docked (non-fullscreen) player bars on desktop (`lg:hidden`, where the side Queue column `lg:flex` is already visible), keeping it on mobile/tablet (`< lg`) and in fullscreen bars.

## Tasks

| ID  | Specs | Task                                                                                                                     | Route        | Commit   |
| --- | ----- | ------------------------------------------------------------------------------------------------------------------------ | ------------ | -------- |
| T1  | S1    | Add guarded stale-chunk reload recovery (`chunk-reload.ts`, `base-layout.astro`, `ShellErrorBoundary.tsx`) + tests       | writer-1     | 38c00466 |
| T2  | S2    | Add in-flight singleflight coalescing to `musicSourceService.getSources` + tests                                         | writer-2     | da4af692 |
| T3  | S3    | Retry transient handshake errors, honor `Retry-After`, omit MAL `Referer` for `animethemes.moe` in `media-fetch` + tests | writer-3     | 64f3cc77 |
| T4  | S4    | Hide queue/list button in desktop docked player bars (`lg:hidden`) + tests                                               | writer-4     | 6c45faae |
| T5  | S1–S4 | Run verification gate (`format → check → check:types → test → build`) and review diff                                    | orchestrator | done     |

## Log

- **L1** (2026-12-18): "al intentar abrir el reproductor de musica me occurrireon estos bugs,y dos cosas me llamaron la atencion 1, que aveces el scrape on deman a animetheme no funciona se puede ver por los 404 y el error de tipos que cuelga el reproductor, ya que una vez que recargue la pagina no hubo rastro de ninguno de esos errores"
- **L2** (2026-12-18): "GET https://anidev.app/media/music/7138/video 503 (Service Unavailable) tambien muchas veces los videos devuelven 5003"
- **L3** (2026-12-18): "aqui esta el error de tipos un import dinamico que falla" (console screenshot showing 404 on `/_astro/audio.C2YNxn4X.js`, `/_astro/labels.DVGrRKWk.js`, `/_astro/MusicSettings.SaQGFjS1.js` and `TypeError: Failed to fetch dynamically imported module`).
- **L4** (2026-12-18): "dale corrige los bugs" — authorized all 3 fixes on `fix/music-player-resilience`.
- **L5** (2026-12-18): "y quita el boton de lista enlos player desktop cuando no esten en pantalla completa" — added S4 / T4.
