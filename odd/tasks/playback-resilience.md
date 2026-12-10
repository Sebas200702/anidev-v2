# Playback resilience — player fallback + always-on source refresh

Episode playback breaks when a provider's stored stream link expires (`sun`
tokens: upstream `403 "Media link is invalid or expired"`) because the player
always starts on the highest-priority source and never moves on. Branch
`feat/playback-resilience` from `master` @`919d6bf`.

## Specs

- **S1** — "en mas vamos a corregir el player": when the active source fails
  to play, the player moves on to the next source by priority on its own
  (same audio group), instead of staying on the error. When every source of
  that audio failed, the viewer sees a clear message and can still pick a
  source by hand.
- **S2** — "despues corrige el refresh on demand de las url y las fuentes":
  stored source URLs are refreshed from the provider service
  (`PROVIDER_SERVICE_URL` → scraper `POST /v1/resolve`, `forceRefresh`), which
  upserts `episode_source` keeping each row `id` (signed URLs stay valid).
- **S3** — "no importa que no responda siempre actualiza": the refresh runs
  every time an episode is loaded, not only after a failure, and a provider
  service that does not answer never blocks or breaks the episode response.
- **S4** — The stream proxy serves the refreshed URL: a manifest request waits
  for an in-flight refresh of its episode, and a manifest that still fails
  upstream triggers one refresh and one retry.
- **S5** — `knob` sources (manifest URL `…/cdn/<hash>?t.m3u8&v.m3u8`) are
  classified as playlists, not segments, so keeply serves them.

## Tasks

- **T1** [S1] Player fallback: pure next-source selection + `usePlayer` error
  watcher in the Video.js island; exhausted-state message — commit: pending
- **T2** [S2,S3] `sourceRefresher` unit in `@streaming`: per-episode
  singleflight, `refresh` + `waitForPending`, never throws — commit: pending
- **T3** [S3] `animeEpisodesService.getEpisode` always triggers the refresh;
  awaits only when there are no sources or `?refresh=1` — commit: pending
- **T4** [S4] `streamingService.handleStreamRequest` manifest path: await
  pending refresh, refresh + retry once on upstream error — commit: pending
- **T5** [S5] `classifyStreamKind` reads `.m3u8` from the query — commit:
  pending

## Log

- **L1** (2026-12-10): user, after diagnosis (sun links expire; player picks
  `sun` first with no fallback; knob misclassified): "en mas vamos a corregir
  el player despues corrige el refresh on demand de las url y las fuentes"
- **L2** (2026-12-10): user, mid-turn: "no importa que no responda spire
  siempre actualiza" → read as: refresh on every episode load, regardless of
  whether the current source works; the page must not depend on the provider
  service answering (fire-and-forget when sources exist).
- **L3** (2026-12-10): evidence — local scraper `POST /v1/resolve`
  `{malId:5114,episodeNumber:7,forceRefresh:true}` → `resolved:true` in ~2 s,
  `episode_source` ids 113/114 kept, `src` replaced; fresh `sun` link plays
  (200 direct and via keeply s1/s2). `PROVIDER_SERVICE_URL` is unset in the
  local `.env`, so today the refresh never runs locally.
