# Tatakai (Toko) — fuente de video de alta prioridad para el player

Integrar tatakai.me como fuente del player vía el pipeline scraper →
`episode_source`. El motor real de Tatakai es **Toko** (`Snozxyx/Toko`,
extensión oficial unificada, 82 providers de streaming) con API Node
self-hosteable. Branches: anidev `feat/tatakai-source` (worktree handfish) ·
scraper `feat/tatakai-source` (worktree `anime-scraper-v2-tatakai`, base
`main@910b6b6`). Estrategia: `ask-on-risk` · Runners: anidev `bun run test`
(Vitest), scraper `bun test`. Doc scraper-side: `odd/tasks/tatakai-source.md`
en el worktree del scraper.

## Specs

- **S1** — Pedido del owner (verbatim): "Vamos a colocar una fuente importante
  para el player vamos a usar tatakai.me". Modo elegido por el owner
  (2026-12-09, pregunta de integración): "Scraper → episode_source
  (Recommended)" — el scraper extrae los streams y escribe filas
  `episode_source`; anidev conserva su player, proxy, subtítulos y
  watch-progress. Prioridad alta: fuente preferida sobre miruro/jkanime
  (asunción declarada en la pregunta, sin objeción).
- **S2** — Extracción vía Toko API self-hosteada (decisión de diseño):
  `GET {TOKO_API_URL}/api/v3/toko/sources?anilistId={id}&episode={n}&stream=0`
  devuelve JSON envuelto `{ sources: [...], byLanguage, byType,
  providerStatus, count, cached, fetchedAt }` (corregido en T1 contra
  `api/src/server.js` del tag pineado — NO es array plano). Cada source:
  `url`, `quality` ('unknown' → null), `headers`, `refererCandidates`,
  `subtitles[{url,label,language,default}]`, `audioLanguage` (default ja),
  `sourceType` + `type` computado, `server`, `providerPriority` (unranked
  1000+). tatakai.me NO expone API pública de video (su dispatch central es
  un stub vacío; el cliente solo probea localhost:8098–8102). Se persiste la
  URL cruda + headers, NUNCA URLs del proxy de tatakai (tokens expirables).
  Sin browser para los providers core.
- **S3** — Provider scraper `tatakai` implementa el contrato existente
  `VideoSourceProvider` (`src/libs/video-providers/types.ts`): `id = 'tatakai'`,
  `resolveEpisode(lookup)` → `{ sources: NormalizedVideoSource[], subtitles:
  NormalizedSubtitleTrack[] }`. Patrón jkanime: promoción directa vía
  `ProviderRegistry.resolveAndPromote` (sin staging), constructor
  `{ origin?, fetchImpl?, timeoutMs? }`, `createProviderFetch()` en prod,
  NUNCA throw — `EMPTY_RESULT` ante cualquier error/timeout/respuesta vacía.
  Registro en `src/server.ts` (ProviderRegistry) + env `TOKO_API_URL` en
  `src/config/config.ts` (default `http://127.0.0.1:8099`).
- **S4** — Reglas de mapeo/filtrado (determinísticas, testables):
  - Solo `sourceType` `hls`/`mp4` (skip `torrent`, `debrid`, `custom`/embed).
  - Audio: `audioLanguage` ja → `sub`; cualquier otro → `dub`.
  - Una fila por `(episode_id, provider='tatakai', audio)`; entre candidatos
    del mismo audio: preferir audio es (audiencia AniDev, precedente jkanime)
    > en > otros; desempate por `providerPriority` ASC, luego calidad.
    `priority = 5` (sobre miruro sun:10 y jkanime:30; lower = mayor prioridad).
  - `serverName = '<Provider> (<LANG>)'` (p.ej. `AnimePahe (JA)`,
    `Cinecalidad (ES)`); `format` del sourceType; `quality` si viene.
  - `headers`: solo `Referer`/`Origin`/`User-Agent` (límite
    `SAFE_ROW_HEADER_NAMES` de anidev); incluir `refererCandidates` si el
    contrato NormalizedVideoSource lo soporta.
  - Subtítulos → `NormalizedSubtitleTrack { provider, language, src }`.
  - Limitación v1 documentada: un solo idioma de dub por episodio; el badge
    `audioLanguage` genérico de anidev (dub→en) puede no coincidir — el idioma
    real es visible en `serverName`. Follow-up: multi-idioma.
- **S5** — anidev: registrar `tatakai: directUrlStrategy` en
  `PROVIDER_STRATEGIES` (`src/domains/streaming/providers/resolver.ts`) +
  tests. Sin cambio en `languages.ts` (el default genérico sub→ja/softsub,
  dub→en aplica; ver limitación S4). Host allow-list: la política dinámica
  existente (DNS público) + headers por fila cubren los CDNs de Toko; solo
  agregar entradas estáticas si una prueba live muestra 403/400 medible.
- **S6** — Sidecar Toko API: servicio Docker autocontenido en `toko-sidecar/`
  del scraper (build desde release/tag pineado de Snozxyx/Toko, puerto 8099,
  healthcheck `/api/v3/health`), compose propio + runbook en
  `docs/tatakai-source.md`. `TOKO_API_URL` ausente/inalcanzable → provider
  devuelve vacío, nunca crash (patrón all-or-none del repo).
- **S7** — Tests offline (mock fetch, patrón `tests/jkanimeProvider.test.ts`;
  CI nunca pega a la red). Verificación live = tarea manual T4: levantar Toko
  API local, resolver un episodio real, promover a la DB local de anidev y
  reproducir vía `/api/stream`.

## Tasks

- **T1** [S2,S3,S4] scraper: `tatakai-provider.ts` + registro (server.ts,
  config.ts) + tests — delegated (writer A) — **done** @ `d8064d7` (RED
  module-not-found → GREEN 8/8 focused; suite 541 pass/97 skip/0 fail;
  build exit 0; biome limpio; corrección de contrato S2: envelope envuelto;
  Risk: item 5 — live probe pendiente T4). Fix timeout `7a656cc`: cold
  fan-out medido 142 s > default 8 s → `DEFAULT_TOKO_TIMEOUT_MS = 180_000`
  - env `TOKO_TIMEOUT_MS` wired en server.ts; RED→GREEN 10/10 focused,
    suite 543 pass/97 skip/0 fail, build exit 0. Spot checks parent: anidev
    resolver 8/8, scraper tatakai 10/10 re-ejecutados ✅
- **T2** [S6] scraper: `toko-sidecar/` Docker + compose + runbook —
  delegated (writer B, paralelo) — **done** @ `6ef6e98` (Toko pineado
  `toko-v4.5.11`/`bc99281`, docker build OK ~40s, `toko.kai` reproducible
  826766 bytes = release asset; compose config OK; Risk: item 5 — runtime
  probe FALLÓ: `Cannot find module '/app/api/src/server.js'` (COPY mixto
  file+dir aplanaba api/src); corrección `8512237` (COPY por entrada):
  build OK, health 200 `toko:true`, smoke live One Piece ep1 → 75 sources
  (hls=10/mp4=11/custom=25/torrent=29), 28 providers, envelope confirmado;
  contenedor running restarts=0, dejado arriba para T4. Cold query: 142 s)
- **T3** [S5] anidev: registro `tatakai` en resolver + tests — delegated
  (writer C, paralelo) — **done** @ `9e4cc8d` (RED observado: non-http src →
  miruro-sealed; GREEN: 8/8 focused; suite 2250 pass/78 skip/0 fail;
  check:types OK; `bun run check` en 0 tras formateo de docs odd/ —
  `f58c002`)
- **T4** [S7] Live probe + promoción local + playback end-to-end — parent +
  verifier (gate: T1–T3) — **done** (probe worker): One Piece real insertado
  (anime 21, episode_id 4); provider resolvió 2 sources en 15 ms (cached):
  `nebula-animegg-sub (JA)` sub/mp4/1080p + `nebula-animegg-dub (EN)`
  dub/mp4/360p, priority 5, headers whitelisted; filas episode_source id 1/2;
  Episode API 200 con playback firmado {sub,dub}; `/api/stream` → 206
  video/mp4 con Content-Range (bytes reales de animegg, sub y dub); página
  `/anime/21/episode/1` → 200. S2/S3/S4/S5 MET. Advisory (pre-existente,
  no causado por el feature): handshake timeout upstream → `500
  UNKNOWN_ERROR` en vez de `503 STREAM_UPSTREAM_ERROR` (animegg 302 →
  vidcache.net lento, intermitente; retry OK). HLS+VTT no ejercitados live
  (ep1 sin hls seleccionado ni subs) → T4-ext. Dev server bind [::1] —
  usar `localhost`, no 127.0.0.1
- **T4-ext** [S4,S5,S7] HLS + VTT live + build gate — delegated (worker) —
  **done**: One Piece ep2 (episode_id 5), fila hls `nebula-megaplay-sub (JA)`
  (source id 3, construida del envelope Toko per S4 — selección del provider
  ya probada live en T4) + subtitle id 1; Episode API 200; manifest master
  200 `application/vnd.apple.mpegurl` con URIs reescritas a `/pl/`; variant
  200 (86 KB); segmento 200 (1 161 464 bytes, MPEG-TS confirmado por `file`);
  VTT 200 `text/vtt; charset=utf-8` (18 KB, WEBVTT válido). `bun run build`
  exit 0 (warnings pre-existentes). Observaciones: `episode_subtitle` no
  tiene columna provider; cold Toko >90 s (éxito ≤240 s); subs `.ass`
  existen upstream (animelok) — verificar normalizeToWebVtt como follow-up
- **T5** Seam checks: suite completa ambos repos + gate anidev — parent —
  **done**: scraper `bun test` 543 pass/97 skip/0 fail (writer A, post-fix);
  anidev `bun run test` 2250 pass/78 skip/0 fail (writer C); spot checks
  parent re-ejecutados (8/8 + 10/10); anidev check 0 errores / check:types
  OK / build exit 0

Forecast de líneas autoradas: ~660 (T1 ~450, T2 ~150, T3 ~60).

## Log

- **L1** (2026-12-09): "Vamos a colocar una fuente importante para el player
  vamos a usar tatakai.me"
- **L2** (2026-12-09): owner elige "Scraper → episode_source (Recommended)"
  en pregunta de integración (iframe embed y API request-time descartados).
- **L3** (2026-12-09): explorers: (a) tatakai.me = SPA Snozxyx/Tatakai; video
  client-side vía extensiones; motor real = Toko con API Node self-hosteable
  (`/api/v3/toko/sources?anilistId&episode&stream=0`), 82 stream providers,
  subtítulos multi-idioma; usar URL cruda + headers, no el proxy del sitio.
  (b) El pipeline de video del scraper YA está mergeado en GitHub main
  (PRs #15–17); el clone local estaba stale (actualizado a 910b6b6). Contrato
  `VideoSourceProvider` + promoción directa jkanime-style mapeados.
- **L4** (2026-12-09): decisiones de diseño: Toko API como sidecar Docker
  (precedente sidecar del repo, prod self-hosted); priority 5; preferencia es
  para dub (asunción audiencia); v1 un solo dub por episodio (limitación
  documentada, follow-up multi-idioma); sin cambios a languages.ts.
- **L5** (2026-12-09): evidencia de implementación: T3 anidev `9e4cc8d`
  (RED→GREEN 8/8, suite 2250 pass/0 fail) + docs `f58c002` (check en 0).
  T1 scraper `d8064d7` (8/8 focused, suite 541 pass/0 fail; contrato Toko
  corregido: envelope `{sources,...}` con `type` computado, quality
  'unknown', audioLanguage default ja). T2 sidecar `6ef6e98` (build
  reproducible) pero runtime probe falló: `Cannot find module
  '/app/api/src/server.js'` → corrección acotada a writer B (en curso).
  Stack local anidev arriba (worker D): postgres/dragonfly healthy,
  migraciones + seed E2E aplicados, `STREAM_SIGNING_SECRET` en `.env`;
  rustrak requirió reemplazar placeholders de `.env.local.example`
  (SESSION_SECRET_KEY ≥50 bytes, SUPERUSER email:password). Nota T4: el seed
  E2E usa IDs sintéticos `999_000_xxx` — el probe live insertará un anime
  real (One Piece, anilistId 21) en la DB local.
- **L6** (2026-12-09): T4-ext done (HLS rewrite + segmento TS 1.16 MB + VTT
  normalizado, build exit 0). RDD assess: anidev `medium/under_budget`
  (201 líneas, review no due — slice pendiente); scraper `high/high_risk`
  (escalado item 5: sidecar Docker deployable + env wiring; 1175 líneas) →
  review nativo due tras el verificador independiente. Verificador
  independiente lanzado (feature completo, ambos repos). Defectos
  pre-existentes registrados como advisories/follow-ups: mapeo 500-vs-503
  en handshake timeout, subs ASS sin verificar, episode_subtitle sin
  columna provider.
- **L7** (2026-12-09): Review nativo completado (0 CRITICAL, 4 WARNING,
  5 ADVISORY). `handfish` limpio (S5). En `anime-scraper-v2-tatakai`
  corregidos los 4 WARNING: (1) validación `http(s):` en `row.url` y
  subtítulos `src`, (2) whitelist de headers case-insensitive con
  canonicalización (`Referer`/`Origin`/`User-Agent`) y rechazo de
  `[\r\n\0]`/vacíos, (3) guard `Number.isFinite(timeoutMs) && timeoutMs > 0`
  en `TatakaiProvider` y `CONFIG.TOKO_TIMEOUT_MS` + validación de
  `episodeNumber` entero positivo, (4) `toko-sidecar/docker-compose.yml`
  bind a `127.0.0.1:8099:8099`. Tests scraper: 16/16 focused, 549/549 unit
  (97 DB skip, 0 fail); Biome limpio. Tests `handfish`: 2250/2250 unit
  (78 DB skip, 0 fail), `check:types` OK. DB local conectada al volumen
  `anidev-v2_postgres_data` (PG 16, 30 565 animes) + migraciones 0018/0019
  aplicadas + provider server en `:8098` + `PROVIDER_SERVICE_URL` en `.env`
  - episodios live resueltos para múltiples animes.
