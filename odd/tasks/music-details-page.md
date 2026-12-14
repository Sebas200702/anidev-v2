# Music details page — a song on the entity-page layout

A details page for every song at `/music/:id/:slug`, built on the shared
`EntityPage` layout (hero, section bar, two columns with a sticky aside) as
drawn in FIG. 01 of the local mockup `docs/mockups/player/music-page.html`
(branch `S-kun-2007/music-page-mockup`). Song cards, song rows and the search
top result open it. Branch `player-add-to-queue`.

## Specs

- **S1** — L1: "en local hay un mockup de eso creala la pagina de detalles de musica e implementala usando el layout de pagina de detalles de las otras entidades".
- **S2** — L2: "las tarjetas de musica no redirigen a la nueva pagina de musica, porque no lo hace y en la busqueda hay un bug el resultado destacado me lleva al anime no a la musica".
- **S3** — Mockup FIG. 01 (route `/music/:id/:slug`): "Héroe como el de anime y manga: banner, portada 240 px con sombra dura, kicker, título, artista y anime enlazados. «Reproducir» es el único primario; «Añadir a la cola», «Añadir a playlist» y compartir son secundarios." "Barra de secciones con anclas". "Cuerpo en dos columnas como el manga: secciones a la izquierda, aside de información sticky a la derecha". "Orden de secciones: Letra → Versiones → Aparece en → Más del artista → Temas del mismo anime. Aside: ficha, playlists que la incluyen, tiendas."

## Tasks

| ID  | Specs  | Task                                                                                  | Route  | Commit   |
| --- | ------ | ------------------------------------------------------------------------------------- | ------ | -------- |
| T1  | S2     | Song rows and the top result link to the song, not the anime                          | inline | 9b46de4f |
| T2  | S3     | `song-details` mapper: kicker, stat, info rows, versions, theme and artist song links | inline | 25503bf7 |
| T3  | S1, S3 | `SongDetails` sections + page route `/music/[id]/[slug]` on `EntityPage`              | inline | 25503bf7 |
| T4  | S2     | Song links point at `/music/:id/:slug`                                                | inline | 25503bf7 |
| T5  | —      | Gate + browser check at 1440 and 390                                                  | inline | 25503bf7 |

## Log

- **L1** (2026-12-14): "en local hay un mockup de eso creala la pagina de detalles de musica e implementala usando el layout de pagina de detalles de las otras entidades"
- **L2** (2026-12-14): "las tarjetas de musica no redirigen a la nueva pagina de musica, porque no lo hace y en la busqueda hay un bug el resultado destacado me lleva al anime no a la musica"; then "has que exista la pinche pagina de musica con el layout de las entidades".
- **L3** (2026-12-14): decisions. Lyrics and playlists are left out: the mockup marks lyrics, user playlists and store links as examples the local base lacks, and the lyrics live in the player. "Add to playlist" has no backend, so the hero holds Play, Add to queue and Share. "Play" keeps the card flow: it plays the song and opens its player page `/music/:id`. The section bar links to anchors on the one page.
