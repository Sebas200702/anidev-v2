# Interface translation, Spanish first

Translate every text AniDev itself writes, starting with Spanish (`es-419`) on a base that accepts many languages. English stays the default at the current URLs.

## Specs

- **S1** — "vamos a hacer la traducion de la pagina en barios ideomas por ahora lo que vamos a traducira manualmente son los textos de la interfaz de todas las paginas y los dicionarios cerrados como los generos las demografias los meses los estados, las temporada"
- **S2** — "lo que queda por fuera son descripciones titulos, articulos y textos grandes" (narrowed by S3: our own long texts are in)
- **S3** — "Privacy, terms, FAQ, about, docs Showcase, design-system, revisión de noticias (internos) estotambien incluyelo todo lo que podamos traducir que venga de nosotros añadelo"
- **S4** — "tambien hay que hacer y gestionar la cahe de todas las versiones y en que ideomas, la idea es abarcar los maximos ideomas posibles"
- **S5** — "tambien me gustaria que hagas un muestreo aleatorio o sistematico y yo reviso tambien para comprobar las traducciones"
- **S6** — "vale al igual con el contexto se puede comprobar los otros ideomas empecemos con el español"

Out of scope: synopses, biographies, work titles and news articles. User-written names (own playlists, room names) are never translated.

## Design

- English keeps unprefixed URLs; other languages use a prefix (`/es/...`). No automatic redirect by cookie or `Accept-Language`, so edge caching stays per URL.
- Cached data stays language neutral; text is chosen at render time.
- Own small typed dictionaries, English as the source. A missing key falls back to English.
- Months, weekdays, numbers and relative dates come from `Intl`.

## Glossary (es-419, draft for user review)

- Address the reader as "tú".
- Kept as is: anime, manga, AniDev, AniParty, opening, ending, OVA, ONA, shonen, shojo, seinen, josei.
- Browse → Explorar · Docs → Documentación · FAQ → Preguntas frecuentes · News → Noticias.

## Tasks

- [x] **T1** (S4) — Spike: `/es` routing, internal links, HTML cache headers (`bab0e87cb`)
- [ ] **T2** (S1, S4) — Translation engine, language registry, key parity (`bab0e87cb`); stale checks pending
- [x] **T3** (S1, S6) — Shell and shared components in Spanish: header, footer, tab bar, account menu, quick search, toaster and confirmation (`2627b1b74`, `3e62b1cfb`, `153b18298`)
- [x] **T4** (S1) — Closed dictionaries and `Intl` formats (`40d805446`, `1b3321b42`)
- [x] **T5** (S1) — Domain interfaces (`6ecf4d2be`, `5274db7f5`, `13fda403f`, `b1aa280c6`, `ca4855980`, `6cdb376eb`)
- [ ] **T6** (S1) — System playlists, emails, OG images
- [x] **T7** (S2, S3) — Long texts: FAQ, about, contact, docs, legal (`13fda403f`); pending user review
- [x] **T8** (S3) — Internal pages: showcase, design system, news review (`13fda403f`)
- [ ] **T9** (S4) — SEO, sitemap, language switcher, edge cache rules and purge; language picker done in the header
- [x] **T10** (S5) — Sampling sheet: `docs/i18n/review-sample-es.md`; marking pending (user)

## Log

- **L1** (2026-12-28): original request, quoted in S1, S2 and S4.
- **L2** (2026-12-28): S3 widened the scope to all text of our own; S5 added the sampled human review; S6 authorised starting with Spanish.
- **L3** (2026-12-28): Engram mirror skipped: no Engram tool in this session.
- **L4** (2026-12-28): `bun run test` on Windows fails 11 tests in 4 files this work does not touch (path separators, disk cache).
- **L5** (2026-12-28): Links built by client scripts and islands are not prefixed yet (T5). Later the same day: links are now prefixed when used and router navigations follow the page language; direct `location` assignments still do not.
- **L6** (2026-12-28): Quick search data rows (season, episode and rank text built by `@search` utils) are still English (T5).
- **L7** (2026-12-28): es-419 writes numbers like English, so figures need no change for this language. The manga page answers 503 on the local database (`staff.birthplace` missing) in English too; its Information panel was checked only through the shared component on the anime page.
- **L8** (2026-12-28): user, verbatim: "tienes permiso a traducir toda la app me voy, continua con todo sin preguntarme me dejas el mustre registrado para revisarlo". Areas were translated by parallel subagents, then integrated here.
- **L9** (2026-12-28): local database restored from the production backup of the day and migrated; the previous one is kept as `anidev_pre_prod_20261228`. This supersedes the 503 noted in L7.
- **L10** (2026-12-28): still English: work titles, names, synopses and news (out of scope); TMDB attribution (required wording); "Song by Artist" composed on the server for party messages; titles stored in queue items (`Episode N`, `Ch. N`); image search and party API error messages; verification email; OG images. System playlist names are not drawn by any interface yet.
- **L11** (2026-12-28): not verified: E2E suite, signed-in screens, party rooms, player and reader overlays in a browser, narrow (phone) widths.

- Manual check on `/es` (2026-12-28): signed-in preferences and onboarding,
  episode player, manga chapter list and reader, AniParty lobby, create dialog
  and room, and phone width (home, anime, anime page, episode, search,
  calendar, manga page). Fixed: the "Discover" settings group and the chapter
  count. E2E repeated after the last translation commit: all non-live specs pass; four AniParty specs failed in the parallel run and passed one at a time.
- Still in English, closed or near-closed catalogs: country names on studio and
  artist profiles (`formatCountry` uses `en`); artist genres, instruments and
  occupations; staff occupations; most staff credit roles. Queue-stored labels
  (`Ch. N`) also stay in English.
- Every value of the closed catalogs is now translated: staff credit roles,
  artist, staff and character facts (`roles-all.es.json`, `facts.es.json`,
  server only) and country names. A second pass checked meaning in context.
  Words with two senses carry a `::sense` marker. Translations are machine
  written and reviewed, not checked by a person; likes, dislikes and hobbies
  come from wiki free text and are the weakest.
