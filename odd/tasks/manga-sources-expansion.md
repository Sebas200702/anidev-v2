# Manga sources expansion (multilingual)

Objective: add every viable manga source so the reader covers many languages; a failing source is replaced by editing the resolver, so each provider is isolated, kill-switchable and never throws. Repo: scraper `/home/sebas2007/orca/workspaces/anime-scraper-v2-local` (+ small anidev changes). Branch work: anidev `feat/multi-device-player`; scraper repo committed by the orchestrator on request. Runner: bun test (scraper), vitest (anidev).
Risk: item 3 (scraper response additive), item 5 (none), legal/ToS note for aggregators.

## Specs

- S1: "tambien busquemos mas fuentes de manga en varios idiomas"
- S2: "novecool" (NovelCool, see feature task T0, already delegated)
- S3: "no importa aplia todas las fuentes si falla solo cambiamos el resolver aplica todas las fuentes de manga"
- S4: Providers to add, in this order, each as its own file + registration + `MANGA_PROVIDER_CHAIN` entry + kill switch env var + fixtures/tests: (1) MangaDex language expansion (ru, de, pl, tr, ar, vi, th, zh, ko, ja, plus any `availableTranslatedLanguage` codes) with `canonical.ts` mapping; (2) MANGA Plus (free chapters only: en, es, pt-BR, fr, de, ru, th, id, vi); (3) Webtoon official (free episodes); (4) MangaKatana; (5) MangaPill; (6) any placeholder id already in the chain whose site is alive on a live probe (inmanga, mangaflix, mangaoni). Dead or blocked sources are skipped and reported (Comick, Bato, TMO family, Japscan).
- S5: Shared infrastructure: Dragonfly cache for MangaDex language feed results (TTL hours) and one shared limiter (5 req/s per IP, at-home 40/min) across scraper instances; `languages[]` per series persisted so the anidev language picker lists only languages with chapters; per-provider circuit breaker (30 min cooldown) and kill switches.
- S6: Ranking per language: official first (MANGA Plus, Webtoon), then MangaDex, then HTML aggregators; ja/ko/zh/tr/pl/ar come from MangaDex only.
- S7: Hard limits: no CAPTCHA or JS-challenge bypass; no account creation or credentials; honest rate limits; images served through our proxy with the right Referer per provider.

## Tasks

- T0: NovelCool provider. Route: delegated (running).
- T1 (S4.1, S5): MangaDex languages + Dragonfly feed cache + shared limiter + `languages[]`.
- T2 (S4.2): MANGA Plus provider.
- T3 (S4.3): Webtoon provider.
- T4 (S4.4-S4.6): MangaKatana, MangaPill, live-probed placeholders.
- T5 (S5): anidev side: language labels for new codes, picker uses `languages[]`, image proxy Referer per provider.

## Log

- L1 (2026-12-13): "tambien busquemos mas fuentes de manga en varios idiomas"
- L2 (2026-12-13): "novecool"
- L3 (2026-12-13): "no importa aplia todas las fuentes si falla solo cambiamos el resolver aplica todas las fuentes de manga"
- L4: research (read-only, 2026-12-13): live scraper providers mangadex (en, es, es-419, pt-BR, fr, it, id), mangalivre (pt-BR), weebcentral (en), manhwaweb (es); chain already has placeholder ids mangapill, inmanga, mangaflix, mangaoni, novelcool; provider interface `MangaSourceProvider` in `src/libs/manga-providers/types.ts`, registration in `src/server.ts`, `guardProvider` never-throw wrapper.
