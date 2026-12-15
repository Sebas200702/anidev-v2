# Player add to queue — cards, heros and episode/chapter rows

An "Add to queue" action for songs, anime and manga: on every card, in the
detail heros and on each episode / chapter of the episodes and chapters tabs.
Branch `player-add-to-queue`, stacked on `feat/player-controls`.

## Specs

- **S1** — L1: "ya sea en mangas y anime uno o varios episodios".
- **S2** — Cards: "que este en las tarjetas ... en las tarjetas lo que es musica se añade enseguida, pero los animes y los mangas te pregunta si todos los episodios, los que no te has visto(mas adelante ya que no hay historial local de vistos) o unos capitulos en especificos".
- **S3** — Detail pages: "en la pagina de detalles en el hero al lado de ver o leer ahora sale añadir a la fila, este tambien te pregunta lo mismo".
- **S4** — Episodes / chapters tab: "en la pestaña de capitulos cada tarjeta te añade ese capitulo directamente".

## Tasks

| ID  | Specs      | Task                                                                                   | Route  | Commit             |
| --- | ---------- | -------------------------------------------------------------------------------------- | ------ | ------------------ |
| T1  | S1–S4      | Shared `QueueAddButton` + `anidev:queue:add` window event and request parsing          | inline | 8efe83cb           |
| T2  | S1, S2, S4 | Queue item builders for episodes and chapters; episode/chapter list fetchers           | inline | 8efe83cb, 7e77dd16 |
| T3  | S2, S3     | Shell listener + `QueueAddPicker` dialog (all / unwatched disabled / specific) + toast | inline | 7e77dd16, 3ee3e210 |
| T4  | S2         | Buttons on anime, manga and song cards (grid, list rows, tiles, theme cards)           | inline | 00f477c0           |
| T5  | S3         | Hero buttons: anime and manga open the picker, song page adds directly                 | inline | c440bbb0, 9993998b |
| T6  | S4         | One-click add on every episode card and chapter row                                    | inline | 1e1becbc           |
| T7  | —          | Gate + browser check at 1440 and 390                                                   | inline | 3f01a501           |

## Log

- **L1** (2026-12-14): "ya sea en mangas y anime uno o varios episodios, la idea que tengo es la siguiente que este en las tarjetas, y tambien en la pagina de detalles, en las tarjetas lo que es musica se añade enseguida, pero los animes y los mangas te pregunta si todos los episodios, los que no te has visto(mas adelante ya que no hay historial local de vistos) o unos capitulos en especificos, en la pagina de detalles en el hero al lado de ver o leer ahora sale añadir a la fila, este tambien te pregunta lo mismo, y en la pestaña de capitulos cada tarjeta te añade ese capitulo directamente esa es mi propuesta"
- **L2** (2026-12-14): decisions taken while building. Cards and heros stay zero-JS Astro; their buttons carry `data-queue-add` attributes and one delegated plain script raises `anidev:queue:add` on `window`; the persistent shell (React) owns the picker and the enqueue. "Unwatched" is shown disabled with a "coming later" hint. Added items are user items (`origin: 'user'`), so a context change never drops them, and the queue reducer already skips resources that are queued. "All" is capped at 500 items per add (a long series would otherwise fill localStorage); the picker says so when it applies.
- **L3** (2026-12-14): requests and findings while testing. "convona add to list y ad to quque, a un dropdow add to con las dos opciones": the anime hero now has one "Add to" menu (native `<details>`) holding Queue and List (9993998b); manga has no list, so its hero keeps the plain "Add to queue". There is no song details page: `/music/[id]` is the song's player page, so the "song page adds directly" button sits under its title there (c440bbb0) and the user said "eso me lleva a la reproduccion de la musica no a los detalles es completamente diferente". Out of this feature, asked by the user, to do next: "en local hay un mockup de eso creala la pagina de detalles de musica e implementala usando el layout de pagina de detalles de las otras entidades", and "añade falback a las caratulas de las plataformas si no hay en niguna añade el poster del anime para que hayan menos canciones sin poster" — "no solo para la pagina de detalles sino tambien para las tarjetas". Fixes from the browser check (3ee3e210): a shift-click range read its anchor too late; a click made before the shell hydrated was lost, so it is now held on `window` and taken when the shell mounts.
