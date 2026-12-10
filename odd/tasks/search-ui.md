# search-ui — quick-search modal + indexable composed-URL search page

Branch `feat/search-ui` · delivery `ask-on-risk` (forecast ~1500 authored lines → chained slices) · runner `bun run test` (Vitest), gate `format → check → check:types → test → build`
Mockups (approved): https://claude.ai/artifact/GUMRzMJhv1Va6XwomwuY6r

## Specs

- S1 Navbar search button opens a quick-search modal: "el boton de la navbar abra un modal para busqueda rapida con pocos resultados". Mockups 1–3: empty state (history if logged in + genre shortcuts), results (tabs Anime/Manga/Music/Characters, 5 rows, no per-tab counts), mobile full-screen. Footer link → full search page.
- S2 Full search page: "si quiero ver mas detalles o aplicar filtros y demas me abra una pestaña de busqueda". Mockup 4: query box, type tabs, filter sidebar (genre, status, format, score, year/season, sort), active-filter chips, 4-col grid, pagination. Filters are a GET form (works without JS).
- S3 Indexed URLs: "vamos a hacer busqueda indexada en las urls para mejorar el seo y tener trazabilidad de las busquedas" + "Con url compuestas para indexar toda la busqueda". Shape `/search/{type}/{segment}…`, e.g. `/search/anime/q-samurai/genre-action/status-finished/score-7`; fixed order (q, genre, status, format, year, season, score, sort, page); multi-value with `+` (sorted); defaults omitted; old `?query=&genre=` and the form's GET 301 to the canonical path; chips/tabs/pages are real `<a href>`.
- S4 Indexing policy: indexable when it has results; `noindex,follow` for 0 results, page>5, 4+ facets; free-text `q-…` pages indexable only after the search ran ≥2 times, else `noindex,follow`; sitemap lists only q-less facet pages with ≥1 result; canonical + rel=prev/next; title/description/H1 from the segments.
- S5 Traceability: each executed search recorded via the search-history service for logged-in users; anonymous searches increment an anonymous query counter (no IP/identifiers) that feeds S4's rule. Approved 2026-12-08: "Sí, aprobadas las tres".
- S6 Modal searches all 4 types through tabs (one `GET /api/search` per active tab). Approved.

- S7 Quick-search redesign from the canvas mockups (https://claude.ai/artifact/9LuWVLuuhaqG1bdhsdkomC, artboards 01–03): "ahora muevete a la rama local donde se esta modificando la search bar y aplica ese rediseño que esta en el artifact". Scope chosen 2026-12-09: "Todo, incluido backend". Idle state = recents (scope + remove) + genre grid with icons; typing state = tab strip with icons, grouped results, preview pane, keyboard footer + Advanced search button.
- S8 More catalogs: "tambien faltan los artistas, el staff, y los estudios en esa busqueda". `GET /api/search` gains `artists`, `staff`, `studios`; the modal adds an **All** tab ("tambien halgo que no hay es ese buscar all") that groups every catalog.
- S9 Music rows reuse the /anime theme row: "en las musicas utiliza el componente que ya existe en la pagina /anime" — compact (48px cover, OP/ED badge, artist, play) — "que se vean los botones de las apps de reproduccion".
- S10 Artist rows: "de los artistas tambien tenemos imagenes porque no las buscas y que sea redonda" — round portrait from the artist's staff record.
- S11 Status chips: "el finishe que no sea texto plano, y esos no son todos los status que existen hay mas buscalos" — every anime/manga status is a dot + label chip (Airing, Finished, Not yet aired, Publishing, On hiatus, Discontinued), raw DB variants normalised, colours from `getStatusColor`.
- S12 Advanced search page from the approved canvas page "Advanced search" (https://claude.ai/artifact/9LuWVLuuhaqG1bdhsdkomC, artboards 05–11): "ahora tenemos que transmitir todas esas funcionalidades y más a la búsqueda completa, la búsqueda avanzada, que se supone que es la más top". Mockup first ("Mockup primero"), approved 2026-12-10 ("Approved, implement").
- S13 Filters on every catalog: "todas las categorias deben tener filtros" + "Manga como anime, Música, Personas, Estudios y revistas". Only data-backed filters (artboard 08): anime (format, status, score, genres, demographic, studio, season/year, sort); manga (format, status, score, genres, demographic, magazine, year, sort); music (type OP/ED, season/year, listen on, has audio, sort); characters (role, appears in anime/manga, dub language, sort); artists (sings OP/ED, songs min, listen on, sort); staff (kind voice actor/staff, dub language, born decade, sort); studios (role, titles min, founded decade, sort); magazines (publishing now, demographic, titles min, sort). Every filter is a canonical URL segment.
- S14 Pages: `/search` landing (trending, recents, catalog tiles with counts, popular genres); `/search/all/q-…` grouped sections; catalog pages with filter sidebar, active chips, sort, grid/list, pagination; phones: rows + filter bottom sheet.
- S15 Top result card above the grid: "pienso que seria mejor una tarjeta horizontal con la misma data que este por encima de la grilla"; the first result also stays in the grid ("no simplemente lo muestras dos veces y ya"); no side preview panel; one variant per catalog (artboard 10); background = blurred brand-blue duotone ("el azul pero mas fuerte mas oscuro y mas blur").

## Tasks

- [x] T1 S3 inline — composed-URL codec: parse/build/canonicalize + tests (pure, `@search/utils/search-url`) · 086a2ca
- [x] T2 S5 inline — query counter: schema + local migration + repo/service, record on execution (RISK item 1: new table, local migration only)
- [x] T3 S3,S4 inline — `/search/[...slug]` route, legacy 301s, robots/canonical/prev-next policy · 795b41a + next commit
- [x] T4 S2 inline — results page UI components (+ showcase entries) · producer facet added to the codec (legacy ?producer= links)
- [x] T5 S1,S6 inline — quick-search modal (`<dialog>` + plain script) wired to header button, mobile, empty state · quick-search lives in shared/components (shared cannot import a domain)
- [x] T6 S4 inline — sitemap segment for facet pages · genre pages with results only; static `/search` -> `/search/anime`
- [x] T7 all — gate, integration/e2e smoke, doubt pass · gate green, api e2e 86 passed; ui smoke fails only on the carousel assertion (local DB is populated)

- [x] T8 S8 inline — `/api/search` types `artists` (new artist search: name match, song/anime counts, staff portrait), `staff` (personService.search), `studios` (producer list, role studio) · API-only: `CATALOG_SEARCH_API_TYPES`; the page codec keeps the 4 page types
- [x] T9 S9 inline — music card carries cover/audio URLs and store links for the compact theme row
- [x] T10 S11 inline — status normaliser + chip (shared) with tests
- [x] T11 S7,S9,S10,S11 inline — quick-search rows/markup per type (thumb shape, chip, trail), All tab (grouped, parallel per-type requests), preview pane, idle state + footer
- [x] T12 all — gate, browser check, doubt pass · gate green (2332 tests), checked in the browser: All grouped, Artists, Studios, preview, chips

- [x] T13 S13 inline — codec: page types `all` + artists/staff/studios/magazines, per-catalog facet keys and whitelist, browse without `q` (pure, TDD) · `SEARCH_KEYS_BY_TYPE`, `SEARCH_CLOSED_FACETS`, `SEARCH_SORTS_BY_TYPE`; legacy reader validates each param through the parser; `@search/constants` split into a folder
- [x] T14 S13 subagents — per-domain filters + browse mode (query optional) with TDD: manga · music+artists · characters+staff · studios+magazines · anime `demographic` added inline; cache keys vary by the new fields (no bump needed); new integration specs written but NOT run (they insert probe rows)
- [x] T15 S13 inline — `searchFacetsService.resolve` (per-catalog vocabularies) → `mapCatalogRequest` → `fetchCatalogRequest` / `catalogSearchService.searchRequest`; `/api/search` delegates through the same mapper
- [x] T16 S14 inline — `/search` landing (trending, recents, catalog counts, genres; adult genres excluded) · `searchPageService.loadLanding`
- [x] T17 S14,S15 inline — All page (`catalogSearchAllService`, 6 per catalog) + `SearchTopResult` (quick-search rows/facts + preview, per-catalog parts, duotone, container queries)
- [x] T18 S13,S14,S15 inline — catalog page: data-driven filter panel per catalog (`buildFilterGroups`), chips for every facet, sort, AnimeCard/SearchCharacterCard grids + linked rows, pagination, CSS-only mobile sheet; showcase entries added
- [x] T19 all — gate green (check 0 errors, types 0, 2624 tests, build ok); browser-checked landing, all, 8 catalogs with filters, form submit, mobile sheet; doubt pass: indexing counts every facet, metadata names every facet

## Log

- L1 (2026-12-08, user): "Vamos a cosntruir la ui faltante para el backen ya creado empezaremos con la busqueda la idea es que el boton d la navbar abra un modal para busqueda rapida con pocos resultados y que si quiero ver mas detalles o aplicar filtros y demas me abra una pestaña de busqueda vamos a hacer busqueda indexada en las urls para mejorar el seo y tener trazabilidad de las busquedas"
- L2 (2026-12-08, user): "Hazme los mockups para aprovarlos"
- L3 (2026-12-08, user): "Con url compuestas para indexar toda la busqueda"
- L4 (2026-12-08, user): "Sí, aprobadas las tres, arranca con el plan"
- L5 (2026-12-09, user): "ahora muevete a la rama local donde se esta modificando la search bar y aplica ese rediseño que esta en el artifact" — answers: work on top of the uncommitted WIP in this worktree; scope "Todo, incluido backend".
- L6 (2026-12-09): studio rows have no logo — `/media` serves no producer images; producer 11 shows as "LaLa" because `producer_title` holds two `Default` titles (data issue).
- L7 (2026-12-09, user): "diseña una barra de scroll acorde a nuestro sistema de diseño y aplicala" — global token-based scrollbar in `global.css` (hairline rail, `border-strong` thumb, editorial-accent on hover); page body keeps `no-scrollbar`.
- L8 (2026-12-10, user): "Bueno, ya terminamos la búsqueda rápida, pero ahora tenemos que transmitir todas esas funcionalidades y más a la búsqueda completa, la búsqueda avanzada, que se supone que es la más top, la más alta, la más calidad. Entonces sigue toda esa línea para que implementes la búsqueda avanzada en la página." — answers: "Mockup primero"; filters "todas las categorias deben tener filtros".
- L9 (2026-12-10, user): mockup iterations — top result as horizontal card over the grid, shown twice, no side panel; blur → brand duotone "mas fuerte mas oscuro y mas blur"; "Approved, implement".
- L10 (2026-12-10, user): "estas tarjetas son diferentes a las que tenemos y estas me gustaron mas sera que ajustas anime card para que se vea asi" + "los personajes tambien" — AnimeCard restyled to the mockup (status chip, `#N` rank badge for the top 100, score on the poster, `TV · Fall 2023 · 28 EP`; card gained optional `season`/`episodes`/`rank`); new round-portrait `SearchCharacterCard` for the character grid (the anime-details cast card keeps its dub-toggle layout).
- L11 (2026-12-10): open items — studio/magazine chips show `Studio #id` / `Magazine #id` (no name lookup); manga, music, artists, staff, studios and magazines render as linked rows (no detail pages / grid cards yet); `showcase/entries.ts` was already over 150 lines; agents' integration specs not run; trending skips `/search/all` queries.
- L12 (2026-12-10, user): advanced-search page completed against the canvas after "extrae el html del artifact y renderizalo en un navegador y has la comparacion con la web" — filter panel, chips, tabs with counts and icons, toolbar (sort only there, grid/list radios), book/song/person/list cards, pager, All sections, landing, mobile rows; option counts ("Yes, add counts"); Picture blur-up everywhere (`@utils/media-variant` LQIP), also in the quick-search modal (`picture-dom.ts`).
- L13 (2026-12-10, user): studio and magazine logos ("Yes, add logos") via `/media/studio/:id/logo` from `producer_media`, square frames; filter groups collapsible + sticky, folding remembered in `localStorage`; All orders catalogs by best match; illustrated empty state; score ties broken by MAL rank (list caches v3); characters without a role show UNKNOWN; top result hidden on phones; compact rows on phones in every catalog and in All.
- L14 (2026-12-10, user): page-wide navigation feedback "en todas las paginas" — `NavigationProgress` in the base layout (loading bar, dim + inert `<main>`, bar completes after the View Transition); shared `Modal` component ("crea un componenete modal y reutilizalo") used by the phone filter sheet (bottom placement) and the quick-search dialog ("Yes, migrate it").
- L15 (2026-12-10, user): music cards — three canvas options (page "Music cards"); user picked A (waveform list row) for the list view and B (compact tile) for the grid with the list/grid toggle; implemented by the `music-card-mockups` session; grid and list play buttons for one song mirror each other's state.
