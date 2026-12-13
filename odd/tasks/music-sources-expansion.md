# Music sources expansion (audio, previews, lyrics)

Objective: more music sources with unified capability flags, duration-aware lyric choice, hardening. Repos: scraper `/home/sebas2007/orca/workspaces/anime-scraper-v2-local` (providers in `src/libs/music-providers/`) and anidev (`src/domains/music/**`). Delivery: ask-on-risk. Runner: bun test (scraper), vitest (anidev).
Risk: item 3 (additive scraper response fields), item 1 only where a persisted column is added (shared with word-synced-lyrics T2).

## Specs

- S1: "Ok has lo mismo para las musicas" (same as manga: "no importa aplia todas las fuentes si falla solo cambiamos el resolver aplica todas las fuentes de manga").
- S2: Add, each behind its own kill switch env var, never throwing, with fixtures/tests: (1) LRCLIB `lyricsfile` word timing + identifying User-Agent (shared with `word-synced-lyrics` T1); (2) duration-aware lyric selection (prefer lyrics whose last timestamp fits the audio/cut duration, reject far-short or far-long, confidence = title + artist + duration + ISRC equality); (3) AnimeThemes hardening (503 back-off, permanent negative/positive cache with `checkedAt`); (4) MusicBrainz + Cover Art Archive (1 req/s limiter, covers and ISRC); (5) Deezer/iTunes regions (`country=jp,us,kr,...`) and ISRC cross-match (never persist signed preview URLs); (6) J-Lyric, then Lyrical Nonsense (romaji/en) once a live probe confirms them; (7) NetEase YRC (eapi) and QQ / Kugou / Kuwo lyrics behind flags (lyrics only, no audio).
- S3: Provider interface gets `capabilities` (audio, video, preview, lyricsLine, lyricsWord, lyricsPlain, translation, cover, metadata), `languages`/`regions`, `rate`; candidates carry `confidence` and `durationMs`.
- S4: Failover per language: ja = LRCLIB+NetEase then Uta-Net/J-Lyric; ko/zh = NetEase, QQ, Kugou, Kuwo then LRCLIB; per-provider circuit breaker with TTL; token-bucket limiter per upstream (LRCLIB 90/min, AnimeThemes 90/min, MusicBrainz 1/s), `Retry-After` honored.
- S5: Out of scope (reported, not added): Apple syllable-lyrics, Invidious/Piped, Musixmatch, Genius, Bilibili, Spotify audio, any DRM-circumventing or login-gated audio, proxying QQ/Kugou/Kuwo/NetEase streams.

## Tasks

- T1 (S2.1, S2.7): word-timed lyrics providers = task T1 of `word-synced-lyrics.md` (single implementation).
- T2 (S2.2, S3, S4): duration-aware selection + capability interface + circuit breaker + limiter.
- T3 (S2.3, S2.4, S2.5): AnimeThemes hardening, MusicBrainz/CAA, Deezer/iTunes regions + ISRC.
- T4 (S2.6): J-Lyric, Lyrical Nonsense after probe.
- T5: anidev side: persisted fields, `music_lyric_cut` interplay, labels.

## Log

- L1 (2026-12-13): "Ok has lo mismo para las musicas"
- L2: research (read-only, 2026-12-13): scraper providers = AnimeThemes (audio+video), iTunes, Deezer (previews), NetEase, LRCLIB (lyrics), Uta-Net (ja plain fallback); no word timing, romaji, ISRC matching or circuit breaker today; AnimeThemes returned 503 during research; Spotify previews removed (2024); Invidious/Piped dead; MusicBrainz/anisongdb/vgmdb unreachable from the research host (unverified).
