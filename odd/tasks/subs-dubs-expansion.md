# Anime subtitles and dubs expansion (all languages)

Objective: more subtitle languages and dubbed audio in every language the sources allow; the SUB/DUB ticket lists every language that has a track. Repos: scraper `/home/sebas2007/orca/workspaces/anime-scraper-v2-local` (`src/libs/video-providers/`) and anidev (`src/domains/streaming/**`, `src/domains/player/engines/episode/**`). Delivery: ask-on-risk. Runner: bun test (scraper), vitest (anidev).
Risk: item 3 (additive `tracks` fields in the scraper response and playback API), item 5 (new env vars/keys).

## Specs

- S1: "y con los susbtitulos de animes , y animes doblados en todos los idiomas" (same exercise as manga and music: "no importa aplia todas las fuentes si falla solo cambiamos el resolver").
- S2: Language matrix UI: the SUB/DUB ticket lists every language that has a track of any kind; picking a language of another kind switches the mode itself instead of the greyed reason 'Requires DUB mode'; translated tracks carry a "machine" badge.
- S3: Subtitles to add in order: (1) audit canonicalization of the 29 languages Miruro already returns (`languages/canonical.ts`, `normalize-languages.ts`); (2) Jimaku (ja, some en; free API key the user creates; env var `JIMAKU_API_KEY`, no key = provider off); (3) SubDL / OpenSubtitles REST for long-tail languages behind a daily quota counter (Dragonfly) and keys the user creates; (4) machine-translated subtitles for missing languages (translate en or ja subs in 3-5 cue chunks with cue-count validation, permanent cache in Postgres per `(malId, episode, lang, origin)`, track flagged `isMachine`).
- S4: Dubs: live-probe it (AnimeUnity, AnimeSaturn), fr (anime-sama, Voiranime), de (AniWorld), pt-BR candidates and add only those that are free, HLS/MP4, no CAPTCHA or JS challenge, no malware hosts; Hindi (Muse Asia / Ani-One) as an external link flag, no extraction. Each provider isolated, kill switch env var, never throws.
- S5: Track model per episode: `{kind: 'sub'|'dub'|'hardsub', lang, label, format: 'vtt'|'srt'|'ass'|'hls'|'mp4', origin, quality, confidence, isMachine}`; per-language priority with failover; reuse `source-health` as circuit breaker.
- S6: Not added: HiAnime, AnimeKai, AnimeFLV (dead), Goyabu and malware-rated sites, Crunchyroll or any DRM, AllAnime as primary, Kitsunekko scraping, anything behind CAPTCHA/JS challenge, account-gated sources.

## Tasks

- T1 (S2): language matrix UI + mode auto-switch + machine badge (anidev player, `engines/episode/{matrix,languages,switch}`, ticket menu).
- T2 (S3.1, S3.2): canonical audit + Jimaku provider (scraper).
- T3 (S4): live probes then provider(s) for it/fr/de/pt-BR dubs (scraper); Hindi link flag.
- T4 (S3.3): SubDL/OpenSubtitles REST with quota (scraper + Dragonfly).
- T5 (S3.4, S5): machine-translated subtitles service + Postgres table (local migration only) + `tracks` model.

## Log

- L1 (2026-12-13): "y con los susbtitulos de animes , y animes doblados en todos los idiomas"
- L2: research (read-only, 2026-12-13): Frieren ep1 has 29 soft-sub languages and dubs en, es-419, es; One Piece 1000 has 9 sub languages and en dub only; no provider supplies fr, de, it, pt-BR, ru or hi dubs; the greyed 'Requires DUB mode' only means another kind is selected, not that the dub is missing. 2026 news: HiAnime, AnimeKai, AnimeFLV, Goyabu down. No 2026 data for AnimeUnity, AnimeSaturn, anime-sama, AniWorld, MonosChinos (probe live before deciding). Jimaku limits unverified.
