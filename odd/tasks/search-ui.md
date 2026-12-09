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

## Tasks

- [x] T1 S3 inline — composed-URL codec: parse/build/canonicalize + tests (pure, `@search/utils/search-url`) · 086a2ca
- [x] T2 S5 inline — query counter: schema + local migration + repo/service, record on execution (RISK item 1: new table, local migration only)
- [x] T3 S3,S4 inline — `/search/[...slug]` route, legacy 301s, robots/canonical/prev-next policy · 795b41a + next commit
- [x] T4 S2 inline — results page UI components (+ showcase entries) · producer facet added to the codec (legacy ?producer= links)
- [x] T5 S1,S6 inline — quick-search modal (`<dialog>` + plain script) wired to header button, mobile, empty state · quick-search lives in shared/components (shared cannot import a domain)
- [x] T6 S4 inline — sitemap segment for facet pages · genre pages with results only; static `/search` -> `/search/anime`
- [x] T7 all — gate, integration/e2e smoke, doubt pass · gate green, api e2e 86 passed; ui smoke fails only on the carousel assertion (local DB is populated)

## Log

- L1 (2026-12-08, user): "Vamos a cosntruir la ui faltante para el backen ya creado empezaremos con la busqueda la idea es que el boton d la navbar abra un modal para busqueda rapida con pocos resultados y que si quiero ver mas detalles o aplicar filtros y demas me abra una pestaña de busqueda vamos a hacer busqueda indexada en las urls para mejorar el seo y tener trazabilidad de las busquedas"
- L2 (2026-12-08, user): "Hazme los mockups para aprovarlos"
- L3 (2026-12-08, user): "Con url compuestas para indexar toda la busqueda"
- L4 (2026-12-08, user): "Sí, aprobadas las tres, arranca con el plan"
