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
- [ ] **T4** (S1) — Closed dictionaries and `Intl` formats: dictionaries, months and seasons applied to the quick search, anime and manga heroes and the Information panel; cards, search pages and calendar pending with their pages (T5)
- [ ] **T5** (S1) — Domain interfaces
- [ ] **T6** (S1) — System playlists, emails, OG images
- [ ] **T7** (S2, S3) — Long texts: FAQ, about, contact, docs, legal
- [ ] **T8** (S3) — Internal pages: showcase, design system, news review
- [ ] **T9** (S4) — SEO, sitemap, language switcher, edge cache rules and purge
- [ ] **T10** (S5) — Sampling sheet: 200 random strings by area, 20 paragraphs, all destructive/account/privacy strings

## Log

- **L1** (2026-12-28): original request, quoted in S1, S2 and S4.
- **L2** (2026-12-28): S3 widened the scope to all text of our own; S5 added the sampled human review; S6 authorised starting with Spanish.
- **L3** (2026-12-28): Engram mirror skipped: no Engram tool in this session.
- **L4** (2026-12-28): `bun run test` on Windows fails 11 tests in 4 files this work does not touch (path separators, disk cache).
- **L5** (2026-12-28): Links built by client scripts and islands are not prefixed yet (T5). Later the same day: links are now prefixed when used and router navigations follow the page language; direct `location` assignments still do not.
- **L6** (2026-12-28): Quick search data rows (season, episode and rank text built by `@search` utils) are still English (T5).
- **L7** (2026-12-28): es-419 writes numbers like English, so figures need no change for this language. The manga page answers 503 on the local database (`staff.birthplace` missing) in English too; its Information panel was checked only through the shared component on the anime page.
