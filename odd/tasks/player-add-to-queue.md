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

| ID  | Specs      | Task                                                                                     | Route  | Commit |
| --- | ---------- | ---------------------------------------------------------------------------------------- | ------ | ------ |
| T1  | S1–S4      | Shared `QueueAddButton` + `anidev:queue:add` window event and request parsing             | inline |        |
| T2  | S1, S2, S4 | Queue item builders for episodes and chapters; episode/chapter list fetchers              | inline |        |
| T3  | S2, S3     | Shell listener + `QueueAddPicker` dialog (all / unwatched disabled / specific) + toast    | inline |        |
| T4  | S2         | Buttons on anime, manga and song cards (grid, list rows, tiles, theme cards)              | inline |        |
| T5  | S3         | Hero buttons: anime and manga open the picker, song page adds directly                    | inline |        |
| T6  | S4         | One-click add on every episode card and chapter row                                       | inline |        |
| T7  | —          | Gate + browser check at 1440 and 390                                                      | inline |        |

## Log

- **L1** (2026-12-14): "ya sea en mangas y anime uno o varios episodios, la idea que tengo es la siguiente que este en las tarjetas, y tambien en la pagina de detalles, en las tarjetas lo que es musica se añade enseguida, pero los animes y los mangas te pregunta si todos los episodios, los que no te has visto(mas adelante ya que no hay historial local de vistos) o unos capitulos en especificos, en la pagina de detalles en el hero al lado de ver o leer ahora sale añadir a la fila, este  tambien te pregunta lo mismo, y en la pestaña de capitulos cada tarjeta te añade ese capitulo directamente esa es mi propuesta"
- **L2** (2026-12-14): decisions taken while building. Cards and heros stay zero-JS Astro; their buttons carry `data-queue-add` attributes and one delegated plain script raises `anidev:queue:add` on `window`; the persistent shell (React) owns the picker and the enqueue. "Unwatched" is shown disabled with a "coming later" hint. Added items are user items (`origin: 'user'`), so a context change never drops them, and the queue reducer already skips resources that are queued. "All" is capped at 500 items per add (a long series would otherwise fill localStorage); the picker says so when it applies.
