# Music details page — a song on the entity-page layout

> **Status: dropped (2026-12-14).** See the last Log entry. `/music/:id/:slug`
> serves the song's player page again; the details page and its code are gone.

A details page for every song at `/music/:id/:slug`, built on the shared
`EntityPage` layout (hero, section bar, two columns with a sticky aside) as
drawn in FIG. 01 of the local mockup `docs/mockups/player/music-page.html`
(branch `S-kun-2007/music-page-mockup`). Song cards, song rows and the search
top result open it. Branch `player-add-to-queue`.

## Specs

- **S1** — L1: "en local hay un mockup de eso creala la pagina de detalles de musica e implementala usando el layout de pagina de detalles de las otras entidades".
- **S2** — L2: "las tarjetas de musica no redirigen a la nueva pagina de musica, porque no lo hace y en la busqueda hay un bug el resultado destacado me lleva al anime no a la musica".
- **S3** — Mockup FIG. 01 (route `/music/:id/:slug`): "Héroe como el de anime y manga: banner, portada 240 px con sombra dura, kicker, título, artista y anime enlazados. «Reproducir» es el único primario; «Añadir a la cola», «Añadir a playlist» y compartir son secundarios." "Barra de secciones con anclas". "Cuerpo en dos columnas como el manga: secciones a la izquierda, aside de información sticky a la derecha". "Orden de secciones: Letra → Versiones → Aparece en → Más del artista → Temas del mismo anime. Aside: ficha, playlists que la incluyen, tiendas."

- **S4** — L4: "tambien añade falback a las caratulas de las plataformas si no hay en niguna añade el poster del anime para que hayan menos canciones sin poster" / "no solo para la pagina de detalles sino tambien para las tarjetas".
- **S5** — L5: "esta pagina de musica esta muy pobre primero esa tarjeta de anime no usa otra mejor que sea horizontal, falta info del artista, una tarjeta de artistas y otras canciones del artista i faltan iconos ilustraciones, se ve muy soso".
- **S6** — L6: "si ves el bug al darle play en la pagina de musica, se abre el reproductor miniatura y deberia es cargar el reproductor en la pagina grande la ur de reproducion deberia ser otra asi como anime y manga"; "en un instante la musica se abre en el mini reproductor y despues es que pasa al tamaño grande eso es un bug, no debe funcionar asi".

## Tasks

| ID  | Specs  | Task                                                                                     | Route  | Commit   |
| --- | ------ | ---------------------------------------------------------------------------------------- | ------ | -------- |
| T1  | S2     | Song rows and the top result link to the song, not the anime                             | inline | 9b46de4f |
| T2  | S3     | `song-details` mapper: kicker, stat, info rows, versions, theme and artist song links    | inline | 25503bf7 |
| T3  | S1, S3 | `SongDetails` sections + page route `/music/[id]/[slug]` on `EntityPage`                 | inline | 25503bf7 |
| T4  | S2     | Song links point at `/music/:id/:slug`                                                   | inline | 25503bf7 |
| T5  | —      | Gate + browser check at 1440 and 390                                                     | inline | 25503bf7 |
| T6  | S4     | Song covers fall back to the anime poster when no store has art                          | inline | f8fec0a3 |
| T7  | S5     | Horizontal anime card, artist card + info, more songs by the artist, icons, illustration | inline | 31108bcc |
| T8  | S6     | Player at `/music/:id/play`, `/music/:id` redirects to details, no mini-player flash     | inline | e845f2c3 |

## Log

- **L1** (2026-12-14): "en local hay un mockup de eso creala la pagina de detalles de musica e implementala usando el layout de pagina de detalles de las otras entidades"
- **L2** (2026-12-14): "las tarjetas de musica no redirigen a la nueva pagina de musica, porque no lo hace y en la busqueda hay un bug el resultado destacado me lleva al anime no a la musica"; then "has que exista la pinche pagina de musica con el layout de las entidades".
- **L3** (2026-12-14): decisions. Lyrics and playlists are left out: the mockup marks lyrics, user playlists and store links as examples the local base lacks, and the lyrics live in the player. "Add to playlist" has no backend, so the hero holds Play, Add to queue and Share. "Play" keeps the card flow: it plays the song and opens its player page `/music/:id`. The section bar links to anchors on the one page.
- **L4** (2026-12-14): "tambien añade falback a las caratulas de las plataformas si no hay en niguna añade el poster del anime para que hayan menos canciones sin poster"; "no solo para la pagina de detalles sino tambien para las tarjetas". Store art (Apple lookup, Spotify oEmbed, iTunes search) already existed in `musicCoverService`; the anime poster is added in `resolveMediaAssets`, so every `/media/music/:id/cover` (page and cards) gets it. Placeholders are cached 5 minutes, so old ones clear on their own.
- **L5** (2026-12-14): "esta pagina de musica esta muy pobre primero esa tarjeta de anime no usa otra mejor que sea horizontal, falta info del artista, una tarjeta de artistas y otras canciones del artista i faltan iconos ilustraciones, se ve muy soso". Evidence: the screenshot song (id 1000070462, "LOST IN PARADISE") is an imported row with no versions and the artist "ALI ft. AKLO" (no MAL id, only this song), so "More by" had nothing to list and the stat read "0 versions". Decision: reuse the player's horizontal `ParentEntityCard` for the anime and the artist, a cover grid for the artist's other songs (an illustration when there are none), brand icons for stores, icons on the section bar, the info rows and versions, and no version count at zero.
- **L6** (2026-12-14): "si ves el bug al darle play en la pagina de musica, se abre el reproductor miniatura y deberia es cargar el reproductor en la pagina grande la ur de reproducion deberia ser otra asi como anime y manga"; then "en un instante la musica se abre en el mini reproductor y despues es que pasa al tamaño grande eso es un bug, no debe funcionar asi". Cause: `openMusicPlayer` plays inside the click (so audio may start) and then navigates; until the player page arrives the current page has no dock, so `resolveDockMode` answered `mini`. Fix: a dock handoff (`@player/utils/dock-handoff`) is pending from the click until the next page load (8 s timeout), and while it is pending the layer is hidden instead of mini. Route: the player moves to `/music/:id/play` (like `/anime/:id/episode/:n` and `/manga/:id/chapter/:c`); bare `/music/:id` redirects 301 to the details page; a song whose slug would be `play` gets `play-song`.
- **Dropped (2026-12-14).** The user, after testing PR #255: "elimina la pagina de detalles de musica, no le veo utilidad esos detalles ya salen en el reproductor". The details page, its components, `mapSongDetails`, `load-song-details` and their tests are removed. `/music/:id/:slug` serves the player page again (as on `feat/player-music`), `/music/:id` and `/music/:id/play` 301 to it, and every song link uses the slug URL. Kept from this work: the anime-poster cover fallback, the review fixes and the "no audio" handling, now on the player page and the cards.
