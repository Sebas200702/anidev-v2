# Word-synced lyrics (Spicy Lyrics style)

Objective: per-word and per-syllable/letter karaoke animation, combining every free word-timing source. Branch: feat/multi-device-player. Delivery: ask-on-risk. Runner: vitest (anidev), bun test (scraper).
Risk: item 1 (new nullable column + persisted format) and item 3 (scraper response contract, additive optional field).

## Specs

- S1 (syllable/letter parts DROPPED, see L-drop): "en las letras karaoke no solo hagas la sincronizacion de las palabra as la animacion de la silaba o letra asi como las spicy lyrics de spotify"
- S2: "combina todas la fuentes e implementalo" — sources combined: LRCLIB `lyricsfile` word sync, NetEase `yrc` (anonymous eapi, behind a flag with short timeout, failure never blocks line-level lyrics), enhanced LRC `<mm:ss.xx>` tags, and a deterministic syllable fallback when no source has words.
- S3: Data model `LyricLine { timeMs, endMs?, text, words?: { text, startMs, endMs, syllables?: { text, startMs, endMs }[] }[] }` on scraper, server and client. Additive and optional.
- S4: Source priority per song: word-synced candidate beats line-only candidate when its line text matches; else keep line-level and use fallback weights (Latin vowel groups, kana mora, CJK per character, pause weight 0.25 between words).
- S5 (syllable and per-letter parts DROPPED, see L-drop; now one fill `<span>` per word, nothing lifts or swells): Render: one `<span>` per syllable with `--p`, one rAF loop writing only the active line, binary search/cursor, no React re-render per frame; long syllables (> ~700 ms) get per-letter swell (scale + glow, max ~12 letters, none for CJK); active word lifts, past/future words dim; `prefers-reduced-motion` = coarse per-word colour switch; RTL via `:dir(rtl)`.
- S6: Offset and "Fit to this version" scale word times with the lines (store word offsets relative to the line start). Translation and romaji layers keep the plain line highlight.
- S7: Storage: nullable jsonb `word_lines` on `music_lyrics` (local migration only; maintainer applies production), backfill for rows with null words via a bounded lazy refetch. Aligned cuts drop `words` and use the fallback.
- S8: Files stay <= 150 lines (`LyricsLine.tsx` splits into `LyricsWord.tsx` + `LyricsSyllable.tsx`).

## Tasks

- T1 (S2-S4): scraper `/home/sebas2007/orca/workspaces/anime-scraper-v2-local/src/libs/music-providers/**`: yrc parser, LRCLIB lyricsfile parser, enhanced LRC parser, resolver merge, `words` in `ResolvedLyrics`; tests. Route: delegated (parallel with T3).
- T2 (S3,S7): anidev schema + local migration + `music-lyrics` types/service pass-through + backfill rule; tests. Route: delegated, after T1 contract is fixed.
- T3 (S4-S6): client `lyric-timing` types, `syllable-weights.ts`, `sync.ts` word scaling; tests. Route: delegated (parallel with T1).
- T4 (S5,S6,S8): `LyricsLine` split, `use-karaoke-fill.ts`, CSS, KaraokeSheet/LyricsStage wiring, showcase/fixtures; live check on 12476/12477/12478. Route: delegated, after T3 and the music QA writer finish (shared files).
- T5: gate once (format, check, check:types, test, integration, e2e).
- T9 (S1,S5 drop): remove syllable/letter rendering (`LyricsSyllable`, `syllable-weights`, `line-syllables`, `syllable-letters`, `syllables` in client types and fit), keep word fill; default `sync` pref `line` (prefs `version: 2`). Route: inline by the lyrics writer.
- T10 (layout): all synced lines share one layout box; emphasis via `transform: scale()`/colour/opacity; measured max neighbour shift 52 px -> 0 px.
- T11 (style): `LyricsStyle` prefs (font, size, weight, colours, translation size/colour) as CSS variables on the stage root, `LyricsStylePanel` from the toolbar, showcase controls.

## Log

- L1 (2026-12-13): "en las letras karaoke no solo hagas la sincronizacion de las palabra as la animacion de la silaba o letra asi como las spicy lyrics de spotify"
- L2 (2026-12-13): "combina todas la fuentes e implementalo"
- L3: research (read-only) found: scraper does the provider calls; netease `/api/song/lyric?lv=1&tv=-1` cannot return yrc, `eapi/song/lyric/v1` anonymous can (per-song coverage, empty for milet); LRCLIB search records carry `hasWordSync` + `lyricsfile` YAML (word start_ms only, ~1.5 words/line); no enhanced-LRC tags found in 4 queries; client already parses inline `<mm:ss.xx>` tags; `use-karaoke-fill.ts` already writes `--p` per word from one rAF loop.
- L-drop (2026-12-13), user decision, verbatim: "sí descártalas y deja línea por defecto" (drop syllables and per-letter animation; line sync is the default; word mode stays opt-in).
- L-jump (2026-12-13), user, verbatim: "cuando la lyric se expande hay un salto brusco creo que deberias dejarle margen para que cresca y tambien deberia poder customizar las fuentes asi como las susbtitulos". Answer to the clarification: "si hazlo" = lyric style for the lyrics only; subtitles keep their own panel.
