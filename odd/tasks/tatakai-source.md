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
  devuelve JSON `SourceResult[]` con `url`, `quality`, `headers`,
  `refererCandidates`, `subtitles`, `audioLanguage`, `sourceType`, `server`,
  `providerPriority`. tatakai.me NO expone API pública de video (su dispatch
  central es un stub vacío; el cliente solo probea localhost:8098–8102). Se
  persiste la URL cruda + headers, NUNCA URLs del proxy de tatakai (tokens
  expirables). Sin browser para los providers core.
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
  config.ts) + tests — delegated (writer A) — pending
- **T2** [S6] scraper: `toko-sidecar/` Docker + compose + runbook —
  delegated (writer B, paralelo) — **done** @ `6ef6e98` (Toko pineado
  `toko-v4.5.11`/`bc99281`, docker build OK ~40s, `toko.kai` reproducible
  826766 bytes = release asset; compose config OK; Risk: item 5 — runtime
  probe pendiente en T4)
- **T3** [S5] anidev: registro `tatakai` en resolver + tests — delegated
  (writer C, paralelo) — **done** @ `9e4cc8d` (RED observado: non-http src →
  miruro-sealed; GREEN: 8/8 focused; suite 2250 pass/78 skip/0 fail;
  check:types OK; `bun run check` falla solo por formato de docs odd/ +
  .atl/ preexistentes, fuera de la superficie del writer — fix pendiente
  parent)
- **T4** [S7] Live probe + promoción local + playback end-to-end — parent +
  verifier (gate: T1–T3) — pending
- **T5** Seam checks: suite completa ambos repos + gate anidev — parent —
  pending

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
