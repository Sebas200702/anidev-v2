# Silent playback — audit and fix every playback source (Spanish included)

Objective: audit every playback source (scraper providers, Spanish ones from scraper PR #20 included) and ship "silent playback": canonical languages, a language selector instead of sources, and cross-user failover.
Branches: app `feat/silent-playback` (stacked on `feat/playback-resilience` / PR #209, with `feat/spanish-stream-hosts` merged in); scraper `feat/canonical-languages` (worktree `~/Projects/anime-scraper-v2-canonical`, stacked on `feat/spanish-stream-sources` / PR #20). Delivery: `ask-on-risk`. Runners: app Vitest (`bun run test`), scraper `bun test`.

## Specs

- **S1 (audit)** — "vamos a auditar y a corregir las fuentes de reproduccion incluida las en español que aun no esntan en main". Measure every provider the scraper resolves, including the Spanish providers of PR #20 (tioanime, animeav1, latanime, animegratis, henaojara), with the method of the pasted report: per source, reproduces / embed / fails, latency, hosts, languages; probe both direct and through the AniDev stream proxy (a 403 direct can be headers). Output: `docs/reports/playback-sources-audit.md` (app repo).
- **S2 (scraper canonical util)** — "Util compartido `src/libs/languages/canonical.ts`: `canonicalizeLanguage(raw, label?) → {code, label} | null`." Output BCP-47 (`es-419`, `es`, `pt-BR`, `pt`, `zh-Hans`, `zh-Hant`…). Accepts ISO 639-1, ISO 639-2 (reuse/extend `ISO639_2_TO_BCP47` from OpenSubtitles and delete the private copy), English names and Miruro truncations. Label disambiguates: "`po`+`POL`→`pl`, `po`+`POR`/Brasil→`pt-BR`, `sp`+Latino→`es-419`, `sp`+Europeo→`es`, `ch`→`zh-Hans`, `tu`→`tr`, `du`→`nl`, `ge`→`de`, `in`→`id`." Native label via `Intl.DisplayNames` with a fixed fallback map. "Un código desconocido devuelve `null` y la pista se descarta". Tests: a table with every observed raw value and its canonical code.
- **S3 (scraper normalization)** — `NormalizedSubtitleTrack` gains `label?`; Miruro and tatakai keep the label. Central normalization in `ProviderRegistry.resolveAll` before dedup: subtitle code canonical, dedup on `code + src`. Sources gain canonical `audioLanguage` ("Miruro: sub = `ja`, dub = `en`. Tatakai: el idioma real que ya calcula. jkanime: `ja`, con hardsub `es`"). Batch path `miruro-promote.ts` uses the same util. Upsert writes `audio_language`.
  - Assumption (Spanish sources): sub = audio `ja` + hardsub `es`; Latino dub = `es-419`; Castilian dub = `es`. Hardsub language goes to a new `hardsub_language` column (needed so Spanish hardsub sources appear under "Subtitulado → Español").
  - Assumption: no new subtitle `label` column; AniDev derives labels from the canonical code.
- **S4 (scraper fixes from the report, revised by S1 evidence)** — "Pedir en paralelo el sub y el dub de miruro, que hoy van en serie." "Bajarle la prioridad a knob mientras su origen esté caído." Option (c): "Bajarle la prioridad a tatakai y descartar `nebula-animegg` (mp4 roto)." Spanish providers' priorities and broken hosts adjusted per S1 measurements.
- **S5 (schema)** — "columna nullable `episode_source.audio_language`. La migración se crea en AniDev, dueño del DDL, y se espeja en el scraper con `bun run schema:mirror`." Plus nullable `episode_source.hardsub_language` (S3 assumption).
- **S6 (AniDev single normalizer)** — "`src/domains/streaming/languages.ts` pasa a ser el único normalizador. Su mapa se amplía con la misma tabla del scraper, como defensa para las filas viejas. `resolveSourceLanguageMetadata` usa `audioLanguage` de la fila, y si falta, cae a la suposición actual." "Se borra el mapa del cliente (`LANGUAGE_LABELS`, `PREFERRED_LANGUAGES`). El servidor ya manda `{language, label}` canónicos." "El repositorio lee `audioLanguage`. El esquema de respuesta mantiene su forma."
- **S7 (cleanup migration)** — "Reescribe los códigos crudos existentes a su forma canónica. Borra los duplicados que choquen en `(episode_id, language, src)`. Los agentes solo la corren en local. En producción la aplica el mantenedor a mano."
- **S8 (playback languages model)** — "`getEpisodePlayback` agrega `languages: PlaybackLanguageOption[]`": `{kind:'sub', language, label}` per available sub language ("El hardsub de jkanime aporta su idioma"), `{kind:'dub', language, label}` per distinct dub audio language; "Cada opción trae su lista **ordenada** de fuentes candidatas"; fallback stays inside the chosen language; added to the response schema. Pure `chooseInitialLanguage(languages, preferred[])`: preferred = `preferredLanguage` (unused input, no persistence) then `navigator.languages`; order: exact match, base language (`es-MX` → `es-419` or `es`), Japanese with sub in the preferred language, first sub option.
- **S9 (player UI)** — "Nuevo menú **Idioma** en los controles, reutilizando `OptionsMenu`, con dos grupos: "Subtitulado" y "Doblado". Reemplaza el menú de subtítulos actual". Choosing a sub language switches the text track; choosing a dub switches audio and source. "`source-picker` sale de la vista y pasa a "Avanzado → Servidor" dentro del mismo menú. Muestra solo nombres de servidor." "`useSourceFallback` sigue, pero sobre las candidatas del idioma elegido." No SUB/DUB toggle or source list visible.
- **S10 (cross-user failure memory)** — Store `src/domains/streaming/cache/source-health/`: key `src-fail:<episodeId>:<sourceId>`, `INCR` + `EXPIRE 1800`; `markSourceFailed`, `getFailureCounts`; fail-open on Dragonfly errors. Marked by the proxy when refresh-and-retry also fails, and by the client: `navigator.sendBeacon` to `POST /api/stream/failures` with `{sourceId, expiry, hmac}` (reuses URL signing; public route, own rate limit `rl:stream-fail:<ip>`, ~20/min). `collectPlayableSources` orders by (has failures, priority, id); failing sources move last, never disappear; if all failed order unchanged.

## Tasks

| ID | Specs | Repo | Route | Status | Commit |
|---|---|---|---|---|---|
| T0 | S1 | both (read-only) + app report | delegated (long live run) | pending | |
| T1 | S2, S3, S4, S5-mirror | scraper | delegated writer (parallel unit) | pending | |
| T2 | S5, S6, S7 | app | delegated writer (parallel unit) | pending | |
| T3 | S10 | app | delegated writer (parallel unit) | pending | |
| T4 | S8, S9 | app | delegated writer (after T2) | pending | |

Route evidence: T1/T2/T3 are independent units with disjoint edit surfaces, each several files / 100+ lines → Writer trigger (a). T4 depends on T2's `audioLanguage`/`hardsubLanguage`. Column contract fixed here so T1 and T2 run in parallel: `episode_source.audio_language text NULL`, `episode_source.hardsub_language text NULL`, values canonical BCP-47.
Risk: T2 item 1 (cleanup migration rewrites stored data — local only); T3 item 2 (public unauthenticated route + HMAC reuse); T1/T2 item 3 (schema contract shared app↔scraper).

## Log

- **L1 (2026-12-11, user)**: "vamos a auditar y a corregir las fuentes de reproduccion incluida las en español que aun no esntan en main" + pasted report "Fuentes de video de AniDev: reporte y plan" (Parte 1 reporte, Parte 2 plan reproducción silenciosa).
- **L2 (2026-12-11, user choice)**: scope = "Auditoría + plan completo Parte 2".
- **L3**: Spanish work outside main: app `feat/spanish-stream-hosts` (74ea135, Referer headers for `.mp4upload.com`, `vidcache.net`, `.vidcache.net`, `.uqload.vc`) merged into `feat/silent-playback`; scraper PR #20 `feat/spanish-stream-sources` (6651aa4) is the base of `feat/canonical-languages`.
