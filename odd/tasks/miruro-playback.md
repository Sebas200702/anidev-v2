# Miruro playback source — proxy HLS firmado + player en anidev

Implementar la fuente de reproducción miruro en anidev-v2 según el plan
conjunto aprobado por el owner (debate scraper↔anidev, 2 rondas). Contrato
del scraper: doc `~/Projects/anime-scraper-v2/odd/tasks/miruro-source.md` y
`~/Projects/anime-scraper-v2/docs/miruro-scraping-methodology.md` (§VIDEO,
T4, T5). Origen del branch: `feat/miruro-playback` desde `master` @`81238ff`
(regla de AGENTS.md: `feat/*` desde master, migraciones local-only).

Branch: `feat/miruro-playback` · Estrategia: `ask-on-risk` · Runner: el que
fije AGENTS.md de este repo (verificar antes de escribir; tests espejo-por-
capa bajo `__tests__/`).

## Specs

- **S-A** — Streaming backend (S1+S2+S4 del plan): `src/domains/streaming/`
  (route → service → fetch util, convención del repo) + ruta
  `src/pages/api/stream/[...path].ts`. `GET /api/stream/{sourceId}/{expiry}/{hmac}`
  con HMAC-SHA256 sobre `sourceId|expiry` y `STREAM_SIGNING_SECRET`
  **opcional all-or-none**: sin env → `404 STREAM_NOT_CONFIGURED` (nunca
  crash de deploy). La firma autoriza el lookup de la fila `episode_source`
  por `id` — jamás se fetch-a una URL provista por el cliente (SSRF colapsa
  a DB + allow-list de hosts). Unseal/reseal en TS (XOR clave repetida +
  base64url sin padding, clave estática `a54d389c18527d9fd3e7f0643e27edbe`
  — portar de `~/Projects/anime-scraper-v2/sidecar/app/unseal.py` y validar
  contra sus goldens) → URL keeply (s1→s2 fallback en serve) con
  `Referer: https://strm.cx/` por mapa per-host (allow-list = guarda SSRF;
  `miruro.tv/` jamás). Reescritura de URIs del m3u8 obligatoria (segmentos
  devuelven URLs firmadas del proxy); Range passthrough (206/Content-Range);
  subtítulos normalizados a `text/vtt` (upstream los sirve como `.jpeg`).
  `headers` jsonb de la fila se mergea POR ENCIMA de los defaults per-host,
  server-side only. Rate limit: buckets manifest/segmentos separados
  (recomendación aprobada #3); ruta en `publicRoutes`; errores nuevos
  (`SIGNATURE_INVALID`, `STREAM_NOT_CONFIGURED`, `STREAM_UPSTREAM_ERROR`)
  en `src/shared/errors/codes.ts` siguiendo el patrón del repo.
- **S-B** — T7 data: `episode_source` gana `provider` (text), `server_name`
  (text, nullable), `format` (hls|mp4|webm), `quality` (text nullable),
  `audio` (sub|dub), `headers` (jsonb nullable), `priority` (int notNull
  default 100) — columnas EXACTAS de `ROADMAP.md:176`. **Índice único
  `(episodeId, provider, audio)`** reemplazando el actual
  `(episodeId, src)` (aprobado #1): `src` pasa a payload mutable (token
  sellado escrito por el scraper, refresh idempotente por upsert). `id`
  serial sigue siendo la clave firmada estable. Migración nacida acá
  (expand-only, nullable salvo lo indicado); `episode_subtitle` y
  `episode_media` SIN cambios.
- **S-C** — Episode API: `/api/anime/[malId]/episodes/[number]` extiende su
  respuesta con `playbackUrl`s firmados por prioridad agrupados sub/dub
  (minteo por-request, nunca stored). GATE: requiere S-B merged + tokens
  sellados ingeridos + verificación de numeración (miruro `ep` = AniList
  absolute vs. lo que hoy llena `episode.number`).
- **S-D** — Player: primer React island `src/domains/anime/components/episode-player/`
  (`client:load`, hls.js + fallback HLS nativo con `Hls.isSupported()`),
  ABR con selector manual, subtítulos `<track>` por language, sub/dub como
  selector de source, watch-progress wired a `/api/user/watch-progress`.
  `hls.js` debe pasar `bun run audit` (fail-closed; si el audit lo marca,
  allowlist entry con nota GHSA — decisión de maintainer, reportar).
- **S-E** — Seguridad/ops: playback público v1 (aprobado #4); runbook de
  rotación (canary del scraper avisa → mantenidor actualiza env de anidev)
  documentado en el header del módulo streaming (aprobado #5). Nada de
  secretos de proxy en vars `PUBLIC_*` (`ROADMAP.md:177`).

## Tasks

- **A** [S-A] Streaming backend completo con tests espejo-por-capa + RED→GREEN — delegated (writer A) — **done** @ `ba9e210`
- **B** [S-B] Migración T7 (columnas + índice único) — delegated (writer B, paralelo) — **done** @ `d817834`
- **C** [S-C] Episode API con playbackUrls firmados + subtítulos (per-request, fuera de caché, degradación segura sin `STREAM_SIGNING_SECRET`) — delegated (writer) — **done** @ `426e498` (177/177 focused tests, biome limpio)
- **D** [S-D] Player island `episode-player` (`hls.js` + fallback nativo, ABR, subtítulos, sub/dub, `PUT /api/user/watch-progress`) — delegated (writer + parent TS mock fix) — **done** @ `b9806bc` (25/25 focused tests, `bun run audit` limpio con `hls.js`, biome limpio)
- **E** [S-E] Runbook + docs — **done** con A (`ba9e210`)
- **Seam check final** (parent): `bun run check:types` 0 errores · `bun run test` 1614 pass / 74 skip / 0 fail (239 archivos) · `bun run build` complete (2.04s).

## Log

- **L1** (2026-12-08): owner (en sesión del scraper): "Vamos con todo
  implementa y dile al agente que anidev que tambien comience tenemos que
  dejar eso listo" — aprueba el plan conjunto con las 5 recomendaciones
  (índice único en metadata; secret opcional all-or-none; rate split
  manifest/segmentos; playback público v1; runbook de rotación canary→env).
  Contrato medido del scraper: token sellado durable (XOR clave estática,
  nada session-bound), keeply s1/s2 con referer `strm.cx`/`ultracloud`
  aceptados (jamás `miruro.tv`), subs WEBVTT disfrazados `.jpeg`,
  `sourceStatusProvider` default `sun`.
