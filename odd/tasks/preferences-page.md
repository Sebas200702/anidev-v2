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
- **S7** "la a" (layout A), "activar o no el reproductor miniatura", "permitir la fila de reproducion convinada", "categoriza correctamente todas las preferencias".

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

## Catalog

Layout A: the index at the left, the settings, and a live preview at the right. Each preference has one home. What every kind of media shares is under Player; what only one kind has is under Anime, Music or Manga. A row that depends on another one is disabled with it. `*` does not exist yet.

| Category | Page | Preferences |
| --- | --- | --- |
| You | Profile | Name; Birthday; Gender; Picture; Banner |
| You | Taste | Interests; Genres; Favorites; How often you watch; How big a fan you are; What you watch most |
| Appearance | Theme | Mode; Theme; Accent; Dark from 20:00 to 7:00 *; Take the color of what I open * |
| Appearance | Text and motion | Text size *; High contrast *; Density *; Animations *; Move the home banner by itself *; Page transitions *; Background art *; Anime titles as * |
| Language | Language | Preferred language *; If it is not available *; Titles *; Show the Japanese title too *; Names *; I prefer them *; Subtitles *; Dubbed audio *; Remember what I choose per anime *; Manga chapters; Lyrics translation |
| Discover | Home | Sections *; AniDev opens on *; Order * |
| Discover | Cards and search | Poster size *; Score *; Year and format *; Mark what is on my list *; Info card on hover *; Results as *; Sort by *; Per page *; Open with filters folded *; Add to list as *; Update my list when I finish an episode * |
| Discover | Spoilers | Cover images *; Hide titles *; Hide descriptions *; Cover who is who in the cast *; Hide related seasons I have not reached *; Hide scores * |
| Discover | What I do not want to see | Mature titles *; Genres *; Formats *; Hide what I dropped *; Hide what I completed * |
| Player | Queue | One queue for everything *; What can go in it *; Add to queue puts it *; When I press play on something else *; Allow the same thing twice *; Upcoming episodes; Upcoming chapters *; Similar songs *; When the queue ends *; Keep it when I close AniDev *; Same queue on all my devices *; Remove what already played *; Ask before clearing * |
| Player | Mini player | Use the mini player *; Without it, when I leave the player *; Use it for *; When I scroll past the video; Outside AniDev, if I change tabs *; On phones too *; Starts at *; Sticks to; Size; Show the lyric line * |
| Player | Controls | Remember the volume *; Start at *; Mouse wheel changes it *; Speed *; Remember the speed per anime *; Jump *; Hold to play at 2× *; Controls hide after *; Time shows *; Open in full screen *; Pause when I change tabs *; Pause other AniDev tabs *; Sleep timer * |
| Player | Shortcuts | One key per action *; Use keyboard shortcuts * |
| Anime | Episodes | When I come back; Openings; Recaps *; Endings *; Play the next episode; Countdown *; Ask if I am still there *; Count as watched at *; List them from * |
| Anime | Quality | On Wi-Fi; On mobile data *; Save data *; Level; Turn it off if the video stutters; Not on battery *; When a server fails *; Remember the server per anime * |
| Anime | Subtitles | Font; Size; Color; Edge; Thickness; Background; Height; Signs and songs on dubbed episodes *; When I mute the video *; Delay * |
| Music | Sound | Crossfade; No silence between songs *; Same volume for every song; Play as; Length *; Quality on mobile data *; Preset *; Play 30 seconds from the cards *; Preview volume * |
| Music | Lyrics | Lyrics; Original; Romaji *; Translation; Highlight by; Scroll by themselves *; Font; Size; Weight; Current line; Other lines; Karaoke background |
| Manga | Reading | Show; Direction; Cover alone in two pages *; Scroll webtoons *; Remember the layout per manga *; Effect; Tap zones *; Open the next one at the end *; Hide the ones I read *; List them from * |
| Manga | Page look | Fit to; Trim margins; How much; Background; Brightness; Night filter; Warmth; Keep the screen on *; Images *; Pages ready ahead * |
| Account | Sign-in and security | Email; Password *; Linked accounts; Open sessions * |
| Account | History and privacy | What I watch and read *; What I listen to *; What I search *; Use all of it for suggestions *; Watched and read *; Songs *; Searches; New playlists are * |
| Account | Devices and data | Same preferences on all my devices *; Preferences *; Choices per anime and manga *; Every preference * |

Left out because they could not work: skipping filler episodes (no such data), turning manga pages with the volume keys (browsers do not expose them) and alerts of new episodes (there is no notification system). List sync has its own feature document.

## Open questions

- The user still has to approve the catalog.
- Titles: the database has Romaji, English and Japanese titles. Synonyms carry no language, so Spanish and the other languages need a source of labelled titles; until then they fall back to the second language.

## Tasks

Written once the catalog is approved.

## Log

- L1 (2026-12-17), from the session that started this one: "Design and build a complete preferences page for signed-in users of AniDev, covering every preference of the app, and deliver it as its own PR (not inside PR 279)."
- L2 (2026-12-17): "que preferencias debe haber, el idioma preferido, por ahora este solo cambia el ideoma de los titulos de anime y  los subtitulos de los episodios, preferir doblaje o subtitulado, cambiar el tema, la calidad de reproduccion, la configuracion de video de anime y de musica crosfade, entre otras propon mas la idea es que anidev sea completamente customizable evalua muchas mas preferencias para aplicarlas"
- L3 (2026-12-17): "si el codigo no lo soporta se implementa la idea es hacer las preferencias enseguida"
- L4 (2026-12-17): "la a, pero siento que me faltan mas preferencias algunas como activar o no el reproductor miniatura, permitir la fila de reproducion convinada y siento que no estan organizadas ni categorizadas de la mejor forma evalua esas y otras posibles y categoriza correctamente todas las preferencias"
