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

## Tasks

- [ ] **T1** (S4) — Spike: `/es` routing, internal links, HTML cache headers
- [ ] **T2** (S1, S4) — Translation engine, language registry, key parity and stale checks
- [ ] **T3** (S1, S6) — Shell and shared components in Spanish
- [ ] **T4** (S1) — Closed dictionaries and `Intl` formats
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
