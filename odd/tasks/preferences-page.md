# Preferences page

One page where a signed-in user controls everything AniDev lets them change, and the preferences the app still lacks.
Branch: `feat/preferences-page`, cut from `feat/auth-onboarding` (PR 279). No push or PR until the user tests it. Mockup: https://claude.ai/artifact/DMfaj6CGARBozt4AuTepW1

## Specs

- **S1** One page with every preference: profile, look, taste, account security, player, manga reader, languages and search history. It works in dark, light and custom themes and on phones.
- **S2** "el idioma preferido, por ahora este solo cambia el ideoma de los titulos de anime y los subtitulos de los episodios".
- **S3** "preferir doblaje o subtitulado".
- **S4** "cambiar el tema, la calidad de reproduccion, la configuracion de video de anime y de musica crosfade".
- **S5** "entre otras propon mas la idea es que anidev sea completamente customizable evalua muchas mas preferencias para aplicarlas". The proposals are the entries marked "Nueva" in the mockup.
- **S6** "si el codigo no lo soporta se implementa la idea es hacer las preferencias enseguida": no entry is shown without working.

## What exists today

| Setting | Stored in | Can be changed at |
| --- | --- | --- |
| Name, birthday, gender, picture, banner | account (`profile`) | onboarding |
| Mode, theme, accent, custom themes | account (`profile.appearance`) | onboarding |
| Interests, genres, favorites, habits | account (`profile`) | onboarding |
| Email verification | account (`user`) | onboarding |
| Linked accounts | account (`account`) | linking endpoint only, no screen and no unlinking |
| Password, open sessions | account (`account`, `session`) | nowhere: no endpoint |
| Search history | account (`search_history`) | `DELETE /api/search-history`, no screen |
| Quality, resume, auto-play, skip, float, mini player, volume, crossfade, enhancement, subtitle style | **browser only** (`anidev:player:prefs`) | player settings |
| Same volume, audio or video mode | **browser only** (`anidev:player:music-prefs`) | player settings |
| Lyrics: layers, visibility, sync, style | **browser only** (`anidev:player:lyrics-prefs`) | player settings |
| Lyrics: offset and fit per song | **browser only** (`anidev:lyrics:*`) | player settings |
| Manga reader: mode, direction, fit, animation, background, brightness, night, margins | **browser only** (`anidev:manga:reader-prefs`) | reader settings |
| Audio and subtitles per anime | **browser only** (`anidev:player:episode-language:*`) | player settings |
| Chapter language per manga | **browser only** (`anidev:manga:language:*`) | reader settings |
| Chapter language everywhere | **browser only** (cookie `manga-language`) | chapter list |
| Folded search filters | **browser only** (`anidev:search-filters:collapsed`) | search page |

## Open questions

- Layout: A (index with live preview), B (cards) or C (one page).
- Titles: the database has Romaji, English and Japanese titles. Synonyms carry no language, so Spanish and the other languages need a source of labelled titles; until then they fall back to the second language.

## Tasks

Written once the layout is chosen.

## Log

- L1 (2026-12-17), from the session that started this one: "Design and build a complete preferences page for signed-in users of AniDev, covering every preference of the app, and deliver it as its own PR (not inside PR 279)."
- L2 (2026-12-17): "que preferencias debe haber, el idioma preferido, por ahora este solo cambia el ideoma de los titulos de anime y  los subtitulos de los episodios, preferir doblaje o subtitulado, cambiar el tema, la calidad de reproduccion, la configuracion de video de anime y de musica crosfade, entre otras propon mas la idea es que anidev sea completamente customizable evalua muchas mas preferencias para aplicarlas"
- L3 (2026-12-17): "si el codigo no lo soporta se implementa la idea es hacer las preferencias enseguida"
