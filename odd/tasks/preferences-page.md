# Preferences page

One page where a signed-in user controls everything AniDev lets them change, and the preferences the app still lacks.
Branch: `feat/preferences-page`, cut from `feat/auth-onboarding` (PR 279). No push or PR until the user tests it. Mockup: https://claude.ai/artifact/DMfaj6CGARBozt4AuTepW1

## Specs

- **S1** One page with every preference except taste (L10): profile, look, account security, player, manga reader, languages and search history. It works in dark, light and custom themes and on phones.
- **S2** "el idioma preferido, por ahora este solo cambia el ideoma de los titulos de anime y los subtitulos de los episodios".
- **S3** "preferir doblaje o subtitulado".
- **S4** "cambiar el tema, la calidad de reproduccion, la configuracion de video de anime y de musica crosfade".
- **S5** "entre otras propon mas la idea es que anidev sea completamente customizable evalua muchas mas preferencias para aplicarlas". The proposals are the entries marked "Nueva" in the mockup.
- **S6** "si el codigo no lo soporta se implementa la idea es hacer las preferencias enseguida": no entry is shown without working.
- **S7** "la a" (layout A), "activar o no el reproductor miniatura", "permitir la fila de reproducion convinada", "categoriza correctamente todas las preferencias".

## What exists today

| Setting                                                                                              | Stored in                                             | Can be changed at                                 |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| Name, birthday, gender, picture, banner                                                              | account (`profile`)                                   | onboarding                                        |
| Mode, theme, accent, custom themes                                                                   | account (`profile.appearance`)                        | onboarding                                        |
| Interests, genres, favorites, habits                                                                 | account (`profile`)                                   | onboarding                                        |
| Email verification                                                                                   | account (`user`)                                      | onboarding                                        |
| Linked accounts                                                                                      | account (`account`)                                   | linking endpoint only, no screen and no unlinking |
| Password, open sessions                                                                              | account (`account`, `session`)                        | nowhere: no endpoint                              |
| Search history                                                                                       | account (`search_history`)                            | `DELETE /api/search-history`, no screen           |
| Quality, resume, auto-play, skip, float, mini player, volume, crossfade, enhancement, subtitle style | **browser only** (`anidev:player:prefs`)              | player settings                                   |
| Same volume, audio or video mode                                                                     | **browser only** (`anidev:player:music-prefs`)        | player settings                                   |
| Lyrics: layers, visibility, sync, style                                                              | **browser only** (`anidev:player:lyrics-prefs`)       | player settings                                   |
| Lyrics: offset and fit per song                                                                      | **browser only** (`anidev:lyrics:*`)                  | player settings                                   |
| Manga reader: mode, direction, fit, animation, background, brightness, night, margins                | **browser only** (`anidev:manga:reader-prefs`)        | reader settings                                   |
| Audio and subtitles per anime                                                                        | **browser only** (`anidev:player:episode-language:*`) | player settings                                   |
| Chapter language per manga                                                                           | **browser only** (`anidev:manga:language:*`)          | reader settings                                   |
| Chapter language everywhere                                                                          | **browser only** (cookie `manga-language`)            | chapter list                                      |
| Folded search filters                                                                                | **browser only** (`anidev:search-filters:collapsed`)  | search page                                       |

## Catalog

Layout A: the index at the left, and a wide live preview centred above the settings. Every control has an icon. Each preference has one home. What every kind of media shares is under Player; what only one kind has is under Anime, Music or Manga. A row that depends on another one is disabled with it. `*` does not exist yet.

| Category   | Page                 | Preferences                                                                                                                                                                                         |
| ---------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| You        | Profile              | Picture; Banner; Name; Birthday; Gender                                                                                                                                                             |
| You        | Lists and progress   | New titles go to *; Move them as I watch or read *; An episode counts from *; New playlists are *                                                                                                   |
| Appearance | Theme                | Mode (dark, light, system, by hour *); Theme; Accent; Tint each page with its artwork *                                                                                                             |
| Appearance | Text and motion      | Text size *; Space between things *; High contrast *; Animations *; Artwork behind pages *; Anime titles as *                                                                                       |
| Language   | Language             | Preferred language *; If it is not available *; I watch episodes *; Titles *; Episodes *; Manga; Lyrics                                                                                             |
| Discover   | Home                 | AniDev opens on *; Order and visibility of each section *                                                                                                                                           |
| Discover   | Cards and search     | Size *; They show *; More details on hover *; Show as *; Start with *; Per page *                                                                                                                   |
| Discover   | Spoilers             | In episodes, cover *; Cover who is who in the cast *; Cover seasons I have not reached *                                                                                                            |
| Discover   | Hidden titles        | Mature titles *; Genres *; Formats *; From my list *                                                                                                                                                |
| Player     | Queue                | One queue for everything *; Keep it *; What I add goes *; Playing something else *; Allow repeats *; Go on to the next; Wait before an episode *; Ask if I am still there *; When nothing is left * |
| Player     | Mini player          | Use the mini player *; When I leave the player *; For *; Also when I scroll past the video; Place; Size                                                                                             |
| Player     | Controls             | Volume when I arrive *; Speed *; Jump *; Hold to play at 2× *; Hide controls after *; Start in full screen *; When I change tabs *; Remember my changes in each title *                             |
| Player     | Shortcuts            | Use keyboard shortcuts *; One key per action *                                                                                                                                                      |
| Player     | Data and battery     | Video *; Songs *; Manga pages *; Pause the image enhancement *; Let the screen sleep while I read *                                                                                                 |
| Anime      | Episodes             | When I come back; Openings; Endings; Recaps *; Start the list from *                                                                                                                                |
| Anime      | Picture              | Quality; Image enhancement; Turn it off if the video stutters                                                                                                                                       |
| Anime      | Subtitles            | Font; Size; Color; Height; Edge; Thickness; Background; Show signs and songs *                                                                                                                      |
| Music      | Sound                | Crossfade; Same volume for every song; Equalizer *; Play the; Length *                                                                                                                              |
| Music      | Lyrics               | Show; Highlight by; Font; Size; Weight; Current line; Other lines; Karaoke background                                                                                                               |
| Manga      | Pages                | Show; Direction; Always scroll webtoons *; Fit to; Trim margins; Effect; Where I tap *                                                                                                              |
| Manga      | Light                | Background; Brightness; Warmth                                                                                                                                                                      |
| Account    | Sign-in and security | Email; Password *; Linked accounts; Open sessions *                                                                                                                                                 |
| Account    | Privacy              | Remember what I *; Use it for my suggestions *; Watched and read *; Songs *; Searches                                                                                                               |
| Account    | Your preferences     | The same on all my devices *; Copy *; Choices in each title *; All preferences *                                                                                                                    |

Merged after the second review, so that no two rows decide the same thing:

- What plays next is decided only in Queue. Episodes, Manga and Music no longer repeat it.
- One preferred language, with four exceptions, in place of one language per use.
- One switch remembers the changes made in each title (language, server, speed, layout).
- Everything that depends on mobile data or battery is in Data and battery.
- Several switches about one thing are one group: what cards show, what spoilers cover, which lyrics show, what is remembered.
- Page transitions and the moving banner follow Animations; songs without silence are Crossfade at 0.

Taste (interests, genres, favorites and habits) is not here: it belongs to the onboarding of a new account, whose steps stay reachable at `/onboarding/taste`, `/onboarding/favorites` and `/onboarding/habits`.

Left out because they could not work: skipping filler episodes (no such data), turning manga pages with the volume keys (browsers do not expose them) and alerts of new episodes (there is no notification system). List sync has its own feature document.

## With and without an account

The rule: what changes how AniDev looks or plays in this browser works for everyone. An account is needed for who the person is, for lists, for what the server has to keep and for more than one device.

| Needs an account                                                              | Why                                                                                          |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Own photos, birthday, gender                                                  | They are uploaded or personal. The name and the pictures of the gallery work without one     |
| My list: where new titles go, moving them, hiding them, marking them on cards | The list lives in the account                                                                |
| Playlists and who sees them                                                   | They live in the account                                                                     |
| Mature titles                                                                 | The stored birthday decides. Anonymous pages never contain them                              |
| For you and Manga you follow (home)                                           | They come from the taste and the list of the account                                         |
| Queue on all my devices, preferences on all my devices                        | There is nobody to sync with                                                                 |
| Remembering and clearing songs and searches, use for suggestions              | Only recorded for signed-in users. Watched and read works, it is already kept in the browser |
| Sign-in and security                                                          | There is no sign-in                                                                          |

Everything else in the catalog works without an account.

How it works for a visitor:

- There is nothing to create: the first change starts the local profile. It is kept in `localStorage`, never in a cookie, so every visitor still gets the same cached page.
- A short script in the `<head>` applies it before the first paint. Signed-in users go through the same script; the account only syncs.
- The page says that the choices are only in this browser. Clearing its data deletes them, and some browsers do it on their own after a while without visits.
- Creating an account uploads the local profile and the progress. Signing in to an account that already has preferences keeps those of the account and adds the progress, with the newest position of each episode.
- Signing out returns to the local profile of the browser, not to the choices of the account.

## Edge cache

Cloudflare stores anonymous pages and the public API routes, so preferences must not add requests or make shared copies personal:

- The HTML of anonymous visitors is the same for all of them. Their local profile is applied in the browser, after the cached page arrives.
- The HTML of signed-in users is already left out of the edge cache by `applyHtmlCache`.
- The routes wrapped in `withPublicCache` (search, lists, details) never read the preferences of the user. What differs per user (title language, hidden titles, covered spoilers) is decided on the page or in the browser, or travels as a query parameter that is part of the cache key.
- No preference asks for new content on every visit; shuffling the home sections was dropped for that reason.

## Open questions

- Titles: the database has Romaji, English and Japanese titles. Synonyms carry no language, so Spanish and the other languages need a source of labelled titles; until then they fall back to the second language.

## Tasks

The page is public at `/preferences/:page`. Each phase ends with the page working; a preference appears on it only once it does something.

| ID  | Work                                                                                                              | Status                             |
| --- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| P1  | Settings kept in the browser and synced with the account (`profile.settings`), applied before the first paint     | done, waiting for the user's test  |
| P2  | Page: categories, search, controls, previews, links from the account menu and the footer                          | done, waiting for the user's test  |
| P3  | What already exists: player, subtitles, music, lyrics, manga reader, theme (also for visitors), profile, searches | done, waiting for the user's test  |
| P4  | Password, open sessions and unlinking accounts                                                                    | done, waiting for the user's test  |
| P5  | Preferred language, subtitled or dubbed, queue and mini player                                                    | done, waiting for the user's test  |
| P6  | Controls, shortcuts, data and battery, endings and recaps                                                         | done, waiting for the user's test  |
| P7a | Cards and search (size, what they show, grid or list, first sort) and titles in Romaji, English or Japanese       | done, waiting for the user's test  |
| P7b | Lists and progress: where new titles go, moving them as I watch, when an episode counts, new playlists            | done, waiting for the user's test  |
| P7c | Spoilers, hidden genres and formats, order and visibility of the home sections                                    | built, waiting for the user's test |
| P8  | Mockup parity (L27): every mockup row as shown; gaps listed in `odd/tasks/preferences-page-gaps.md`               | U1, U3, round 2 built; U2-U5 open  |

## Log

- L1 (2026-12-17), from the session that started this one: "Design and build a complete preferences page for signed-in users of AniDev, covering every preference of the app, and deliver it as its own PR (not inside PR 279)."
- L2 (2026-12-17): "que preferencias debe haber, el idioma preferido, por ahora este solo cambia el ideoma de los titulos de anime y los subtitulos de los episodios, preferir doblaje o subtitulado, cambiar el tema, la calidad de reproduccion, la configuracion de video de anime y de musica crosfade, entre otras propon mas la idea es que anidev sea completamente customizable evalua muchas mas preferencias para aplicarlas"
- L3 (2026-12-17): "si el codigo no lo soporta se implementa la idea es hacer las preferencias enseguida"
- L4 (2026-12-17): "la a, pero siento que me faltan mas preferencias algunas como activar o no el reproductor miniatura, permitir la fila de reproducion convinada y siento que no estan organizadas ni categorizadas de la mejor forma evalua esas y otras posibles y categoriza correctamente todas las preferencias"
- L5 (2026-12-17): "me gusta pero me quedas a deber los iconos en los imput, que las previwes de arriba no estan centrada y son muy pequeñas y que siento que hay preferencias redundantes y mal organizadas todavia"
- L6 (2026-12-17), about "Shuffle the sections on each visit": "este no se puede, ya que la pagina se cachea en cloufare para reducir peticiones y que cargue todo mas rapido"
- L7 (2026-12-17): "esta son secciones para el usuario logueado verdad, pero la idea tambien es hacer perfiles locales no pelearia con la cache o se construyen con una cookie no se?"
- L8 (2026-12-17): "si, pero hay que definir que puede hacerse sin cuenta y que no"
- L9: the home has no "Continue watching" nor sections from the list today, and its shelves have no fixed identity. Both have to be built before they can be ordered.
- L10 (2026-12-17): "todo el taste hace parte del onboarding cuando se crea cuenta yo lo sacaria"
- L11 (2026-12-17): "Sí, constrúyela".
- L12: migration `0042_profile_settings` adds `profile.settings`; production has to apply it before this code is deployed.
- L13: shown only when it works, so P1 to P4 leave out every preference marked `*` except text size, high contrast, reduced motion, the mode by hour, the password and the sessions. Lyrics keep "Show lyrics" as its own switch.
- L14: unlinking an account and setting a first password ask for a session of less than a day (`SESSION_NOT_FRESH`).
- L15 (2026-12-17): "Sí, sigue" (P5). The preferred language decides the audio and subtitles of the episodes; titles wait for P7, and manga and lyrics keep their own choice.
- L16: without the mini player, only what the viewer leaves behind by changing page is hidden. Something started from a card still shows it: it has no other controls.
- L17: with one queue per kind, the queues put aside last until the page is reloaded. Keeping the queue after closing is off by default, so a new tab still starts empty.
- L18: left out of the queue until they do something: repeats, what playing something else does, the wait before an episode, "still there" and what happens when nothing is left.
- L19 (2026-12-17): "Sigue con controles" (P6). Endings and recaps take the choice the openings had until now. A song or trailer starts at normal speed; the chosen speed is for episodes.
- L20: left out of P6 until they do something: holding to play faster, starting in full screen, a floating window on changing tabs, the wait before the next episode and, for songs and manga, mobile data and battery.
- L21 (2026-12-17): "dale, sigue con P7". Split into P7a and P7b, written in parallel (disjoint files; P7a owns `catalog/index.ts`, `catalog/types.ts`, the boot script and `styles/settings.css`, and registers the Lists page P7b creates), then P7c.
- L22: left out of P7 until they can work: mature titles (no age gate nor `full` variant path yet), cards per page (fixed `SEARCH_PAGE_SIZE` and canonical search URLs), more details on hover (cards carry no synopsis), "AniDev opens on", "Continue watching" and list sections on the home (L9), covering seasons not reached (needs per-title progress in the browser), and titles in languages other than English and Japanese (open question). "Anime titles as" and "Titles" decide the same thing: only Titles, under Language, stays.
- L23: P7a done (S1, S5, S6, S7). Discover > Cards and search: size, parts shown, results as, start with (only for a search without words; choosing "Default" in the menu keeps it for that URL in the session). Titles under Language (Romaji, English, Japanese, follow preferred language) swap text in the browser from `data-title-en/ja`; cards carry both titles, `animeList`, `searchAll`, `producerStudioPage` and `artistDetail` cache versions bumped. The anime hero title is left as is (the h1 and its Japanese subtitle already exist and the h1 is indexed).
- L24: P7b done (S1, S5, S6). You > Lists and progress (account only): new titles go to, move them as I watch (off by default), an episode counts from (50 to 100 %, 90 % when not sent). `PUT /api/user/watch-progress` takes the optional `moveInList` and `completionThreshold`; old bodies behave as before. The list moves in one statement (`advanceFromProgress`: episodes never go down, `completed` and `dropped` are never touched) with the episode number of the database, and a failure there never fails the progress save. "New playlists are" is left out: no screen creates playlists yet; `POST /api/user/playlists` already takes `visibility`.
- L25: gate on P7a + P7b: `check:types` and `build` pass. `settings-store.test.ts` and `setting-row-script.test.ts` (6 tests) fail the same way on the base commit: `localStorage` is undefined under this Node without `--localstorage-file`; not part of this change.
- L26: P7c (S1, S5, S6, S7). Discover now holds Home, Cards and search, Spoilers and Hidden titles. Spoilers: `data-spoiler` on the episode thumbnail and title (list), the cast poster, and on the episode page (`ItemContext` artwork, title, description, and the neighbour cards, through its `spoilers` prop); `data-spoilers` on `<html>` and a delegated click/Enter/Space reveal (`spoiler-cover`). Inside or around a link, or on a heading, the first press only uncovers (the next one follows the link) and nothing is added for screen readers, which read the text as before; only a standalone part gets `role=button`, a tab stop and the label "Hidden to avoid spoilers, press to show". Hidden titles: formats only, cards carry `data-format` (genres left out: cards carry none and would need a join on every card list). Home: new `order` control (move up/down plus a switch per section) stored as `site.home.sections`; sections have stable keys (`spotlight`, `banner`, `dossier`, `shelf-anime-1`, `shelf-manga`, `shelf-anime-2`, `shelf-music`, `search-cta`) and the browser writes a small style sheet only when something is hidden or moved. CSS of the Discover choices lives in `styles/settings-discover.css`. Shelf keys come from the slot of each shelf in `HOME_SHELF_LAYOUT` (`homeShelvesService` adds `slot`), so a failed shelf leaves a gap instead of shifting the next key. The episode page also has a real "Show spoilers" button (`<SpoilerCover button />`), visible only while something is covered, that uncovers the whole page, so the covered `h1` (kept a heading) can be uncovered from the keyboard.
- L27 (2026-12-17), about "Tint each page with its artwork": "y esta funcion negro". Then: "Hazlo tal cual el mockup no te pongas a inventar ni saltar cosas". Supersedes L13, L18, L20 and L22: every row of the mockup ships as the mockup shows it (labels, options, ranges, defaults, account rules), nothing left out and nothing added. P8 audits the mockup against the code and builds every gap.
- L28: P8-U1 built (You, Appearance, Language, row-level account lock, site and language previews, art tint on resource pages only). Blocked consumers are listed at the end of `odd/tasks/preferences-page-gaps.md`.
- L29 (2026-12-17), user corrections during P8: "de donde sacas esos colores genio no tienen relacion ni con los banners ni con los posters , ademas en el inicio deja el color por defecto solo funciona en los recursos"; "que ocupe todo el ancho"; "la barra izquierda sea mas ancha"; "te dije ocupar todo el ancho, pero siguiendo la guia de pading"; "corrige que la barra de scroll esta muy pegada". Done: art tint scores vivid hue buckets from the hero poster only, home keeps `#4a89ff`; layout is full width with `page-gutter`, index 19.5rem with `pr-3` and a stable scrollbar gutter.
- L30: P8-U3 + round 2 built: player pages (Queue, Mini, Controls, Shortcuts, Data and battery), per-option account lock, shortcuts as the mockup (Space toggles, `/` searches), Ask me dialog instead of `window.confirm`, Save as playlist, account queue sync (`user_queue`, migration 0043, GET/PUT `/api/user/queue`), manga Light pages (`?size=light`, 960 px webp), per-title speed/server/layout, language defaults es-419/en/sub. Blocked (human decision): manga chapters moving a list (no manga list table); songs Light (no low-bitrate source or transcoder). Security verifier on the queue route and manga light: PASS, notes: uncached `/api/user/queue/similar`, keepalive 64 KB limit on page-close flush, light resize failures not cached. Gate: format, check (warnings only), check:types, test (8237 passed), build all pass. Browser test on :4323: 24 preference pages render; tint, cards, hidden formats, spoilers, text size/spacing/contrast apply; player and reader untested (no local sources).
- L31 (2026-12-17): "me falto otra preferencia al acabar un anime que hacer encolar la siguiente temporada reproducir algo recomendado, salir etc lo mismo en las musicas o mangas o ya esta?" then "considero que es mejor una configuraciin para todos". Decision: keep the single `player.queue.onEnd` row ("When nothing is left") for every kind and add two options: "Next season" and "Exit". Assumptions: Next season queues episode 1 of the direct Sequel (anime) or chapter 1 of the Sequel (manga); a song has no season, so it plays something similar; with no sequel it plays something similar. Exit closes the player and goes back to the title's page (song: closes the player). Also fix "Play something similar" for manga, which queued an episode instead of a chapter.
- L32 (2026-12-17), about "Next season": "tiene que avisarte que pa a pasar a la secuela". Before the sequel starts, the player shows a notice naming the sequel with the existing "Wait before an episode" countdown and a way to play now or cancel (cancel = stop). Same for the manga reader before opening the sequel's chapter 1.
- L33 (2026-12-17), about the Next season notice: "al acavarse no que sea segundos antes para que justo al final cargue el siguiente". The notice shows before the episode ends (from the "Wait before an episode" seconds before the end, or from the ending/credits start when known), counting down to the end, so the sequel loads right when the episode finishes. Cancel during the episode means it stops at the end. The manga reader keeps showing it on the last page.
- L34 (2026-12-17): "verifica y has pr". Merged origin/master (a49941c7; PR #281 edge-cached signed-in HTML): account settings now hydrate from `/api/user/me` on cached pages; a self-recursive `syncAccountNow` from the merge was fixed in 982db3e6 (security verifier PASS on `/me`, cache, shared device, XSS, hint cookie). E2E specs updated for the Space shortcut, the es-419 default and slow tab hydration (86cf4673). Gate: check, check:types, test (8412 passed), build pass; e2e 131 passed; integration 320 passed, 1 env failure (storage needs MinIO). Local DB needed 0038 applied by hand.
- L35 (2026-12-17), next iteration (not in PR #283): "sabes que falto, prefenrecias de audio ecualizacion, normalizacion de volumen etc, anotalo para otra iteracion". Audio preferences: equalizer (the mockup's Music page row), volume normalization across songs and episodes, and the rest of the audio rows the mockup lists (to audit against the mockup when the iteration starts, with U4). Gaps file rows: "Same volume for every song" exists but defaults off (mockup: on); "Equalizer" (Flat, Bass, Vocals, Night) is missing (BiquadFilter chain in `src/domains/player/engines/audio/graph.ts`). Normalization should also cover episodes. Then (verbatim): "la idea es que sea global no solo para musica tambien se aplique a los animes". Decision: audio preferences (equalizer, normalization, the rest) are one global set that applies to everything the player plays, songs and anime episodes alike, not a Music-page-only setting.
- L36 (2026-12-17): "es mas lo puedes hacer ahora mejor, que tenga perfiles preconfigurados, normalizador de volumen control de volumen general musica anime trailers, con hasta 150% ecualizacion completa de todo el audio," then "entre otros". Pulled forward from L35 into P9 now. Spec (assumptions marked A):
  - One global Audio page (Player > Sound, `/preferences/sound`), applied to everything the player plays: songs, anime episodes, trailers, previews.
  - Volume: General, Music, Anime, Trailers, each 0–150 % (final gain = general × kind). A: default 100 % each.
  - Volume normalizer, global (replaces `music.normalize` "Same volume for every song", migrating its stored value); default on (mockup).
  - Full equalizer: preamp plus a 10-band graphic EQ (31, 62, 125, 250, 500, 1k, 2k, 4k, 8k, 16k Hz), ±12 dB each, with a live curve.
  - Preset profiles: Flat, Bass boost, Treble boost, Vocals / dialogue, Night (quiet peaks: dynamic range compression), Cinema, Loudness. Editing any band switches to Custom; Custom is kept.
  - "Entre otros" (A): night mode compression toggle, dialogue boost, stereo balance (L/R), mono audio.
  - Safety (A): a limiter after the gains so 150 % and EQ boosts never clip.
  - Where audio cannot pass through Web Audio (e.g. a cross-origin trailer iframe), apply the volume only, capped at 100 %, and say so in the row hint.
