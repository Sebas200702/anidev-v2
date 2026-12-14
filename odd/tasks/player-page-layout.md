# Player page layout — one shared anatomy for the episode, song and chapter pages

Objective: replace the per-player page markup with one reusable layout and shared presentational blocks, so every player page (episode, song, manga chapter) converges on the approved anatomy. Branch: `feat/player-layout` (from `master`). Runner: `bun run test` (Vitest); gate `format → check → check:types → test → build`, plus `test:e2e` (layout wiring). Approved mockup: canvas artifact "Reproductor — aside de ajustes" (boards 00, 01, 03, 05, Móvil página, Móvil cola). No push or PR until the user has tested every feature by hand; then one PR per phase.

Phases: **P1 page layout** (this document's tasks), **P2 shared control bar + meta line**, **P3 settings aside replacing the floating menus**. P2 and P3 get their tasks appended here when P1 closes.

## Specs

- S1 — Reusable layout, not one-by-one edits. User: "para mejores resultados y mas convergencia hay que hacer un layout y componentes reutilizables en vez de cambiar uno por uno los reproductores".
- S2 — Pages with their own route change anatomy; trailer excluded. User: "me gustaria cambiar la anatomias de los que tiene pagina propia el unico que no tiene es el trailer y esta justificado".
- S3 — Previous item button and item description. User: "hay dos cosas que me falta el boton de episodio anterior, y la descripcion del capitulo".
- S4 — Item image in the context block, parent entity below. User: "quiero añadir que en ese contexto se añada el tubnail del capitulo en episodios, la primera pagina en manga o el poster de la musica, y por debajo una seccion dedicada a detalles del anime manga o artista al que pertenece ese elemento".
- S5 — Compact blocks with icons. User: "demaciados detalles, lo haria mas compacto, falta el uso de iconos" — "tambien lo haria un poquito mas compacto". On phones the entity card is roomier: "en telefonoesta demaciado muy compacto".
- S6 — Artist details from staff. User: "del artista no puedes sacar mas info, con su relacion con staff?".
- S7 — Album artwork when it exists. User: "si tenemos las caratulas del los albunes porque no las usas?".
- S8 — The aside is the playback queue, sticky and full height. User: "ese aside no es solo los episodio, recuerda es la cola de reproduccion" — "este aside debe ser del alto disponible en pantalla y sticky tenlo en cuenta cuando se vaya a hacer en codigo".
- S9 — Queue artwork follows the item kind. User: "el tubnail de los episodios es rectangulas solo las musicas y los mangas son cuadrados".
- S10 — Title converges below the player. User: "hacer que todos los reproductores converjan por ejemplo el de anime tiene el titulo arriba ci¿uando el resto lo tiene abajo".

## Tasks

| ID  | S#             | Unit                                                                                                                                                                                                                                  | Route  | Status  | Commit |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------- | ------ |
| T1  | S4, S5         | `ItemContext` presentational block (`@player/components/ItemContext`): image with `aspect` video / square / page, kicker, title, icon meta list, 2-line description, empty-description copy; showcase entry + fixture                | inline | done | 2a2d598c |
| T2  | S4, S5, S6     | `ParentEntityCard` (`@player/components/ParentEntityCard`): poster or photo, kicker, title + alternate title, icon meta list, 2-line synopsis, CTA; roomier phone layout (meta grid, genre chips, 3-line synopsis); showcase entry   | inline | done | 2a2d598c |
| T3  | S1, S8, S10    | `PlayerPageLayout` (Astro): gutter, breadcrumb, `PlayerDock` with the queue aside sticky at full viewport height (only the groups scroll), slots for context and entity; title lives in the dock meta line, not above the player     | inline | done | fd9b4b86 |
| T4  | S8, S9         | Queue rows: artwork aspect by kind (episode/trailer 16:9 96×54, music/manga square 54×54) in `QueueRow` and the SSR markup                                                                                                            | inline | done | fd9b4b86 |
| T5  | S2, S3, S8     | Episode page on the layout: episodes join the queue (episode window as upcoming items), `EpisodeWatchAside` and `WatchEpisodeHeader` leave the page, previous episode reachable from the bar; context = episode, entity = anime     | inline | done | fd9b4b86 |
| T6  | S2, S6, S7     | Song page on the layout: context = song (cover from the song or its duplicate row, fallback anime poster), entity = artist from `staff` (photo, about without social lines, theme/anime/MV counts, other songs)                     | inline | pending |        |
| T7  | S2, S4         | Chapter page on the layout: context = chapter (first page when the source has it, else drawn placeholder), entity = manga (cover, authors, score, chapters/volumes, status, serialization, genres)                                  | inline | pending |        |
| T8  | S8             | Phone: queue button with a count badge in the bar and a "Queue · up next" peek card under the context block, both opening `QueueDrawer` (70dvh sheet)                                                                                | inline | pending |        |
| T9  | —              | Gate (format, check, check:types, test, build) + e2e for the three routes + browser check at 1440 and 390                                                                                                                            | inline | pending |        |

## Log

- L1 (2026-12-14): "listo empecemos a aplicar, para mejores resultados y mas convergencia hay que hacer un layout y componentes reutilizables en vez de cambiar uno por uno los reproductores"
- L2 (2026-12-14): branch decision — "player integrencion ya esta en master, se merjio desde otro pc, todo esto va es en una rama nueva y limpia desde master". Order decision: page layout first (P1), then control bar (P2), then settings aside (P3).
- L3 (2026-12-14): master UI copy is English (`Queue`, `Play`, `Episode`); the mockup copy is Spanish. Implementation follows the repo language; the mockup strings are translated.
- L4 (2026-12-14): exploration — `PlayerDock` already renders a sticky queue aside for music/trailer/manga (`hasQueue`) with a `<slot />` in the main column; the episode page instead renders `EpisodeWatchAside` beside it and `WatchEpisodeHeader` above the player (commit e24f7b86, to be undone per S10). Song covers often live on a duplicate `music` row (e.g. 12293 has none, 1000075552 has two), so T6 needs a cover fallback.
- L5 (2026-12-14): T3–T5 — `PlayerPageLayout` + `PageBreadcrumb`; `PlayerDock` now shows the queue column for every kind (episodes included) at the full viewport height (`lg:h-[calc(100dvh-…)]`, groups scroll inside); the queue thumbnail width rule (`getQueueThumbWidthClass`) is shared by `QueueThumb` and the SSR prerender (it forced 54px before). Episode page renders through the layout with `mapEpisodePageBlocks`; the page loader also loads the full anime record (optional, `null` on failure). `EpisodeWatchAside` and `WatchEpisodeHeader` removed (S10 undoes e24f7b86). Local `node_modules` lacked `zustand`/`wanakana` from master; `bun install` fixed 110 failing test files. Suite 884 files green, check:types clean.

- L6 (2026-12-14): browser check of `/anime/52991/episode/7` at 1440×900 and 375×812. Fixed: the queue column stayed at `max-h-[70dvh]` on desktop (now `lg:max-h-none`, 804px tall at 900); the entity kicker showed twice (`.kicker` is unlayered and beats `sm:hidden`, so the breakpoint classes moved to wrappers); stacked meta labels wrap on phones; the studio entry lists every studio (`LaLa · Madhouse`). Phone still stacks the full queue under the page: T8 replaces it with the peek card + drawer.
