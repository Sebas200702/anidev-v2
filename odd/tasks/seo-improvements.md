# SEO improvements — anidev.app

Objective: fix the SEO audit findings (2026-12-16) and add per-tab Open Graph images using the AniDev logo.
Branch: `feat/seo-improvements` (from `fix/entity-urls-descriptions`, which carries the entity URL helpers). Delivery: `ask-on-risk`. Test runner: Vitest (`bun run test`).

## Specs

Audit source: seo-audit skill (coreyhaines31/marketingskills v2.3.1), code + live curl audit of https://anidev.app on 2026-12-16.

- **S1 Structured data.** Audit: "No JSON-LD anywhere" (0 `ld+json` blocks on 14 live pages). Emit schema.org JSON-LD: anime → `TVSeries`/`Movie`, manga → `Book`/`ComicSeries`, character/staff/artist → `Person`, song → `MusicRecording`, studio/producer/magazine → `Organization`, every entity detail page → `BreadcrumbList`, home → `WebSite` + `SearchAction`. JSON must be escaped against `</script>` injection.
- **S2 Sitemap coverage.** Audit: "Sitemap covers only anime" — children are static (2), anime (29,623), genres (20). Add segments for manga, character, staff, studio, magazine, artist, music, each with the same safe-content floor the pages use, plus indexable tab URLs (see S5). Add `<lastmod>` where a real change date exists; omit it otherwise.
- **S3 Meta descriptions.** Audit: anime description is the full synopsis (1030 chars), manga 773 chars; anime without synopsis all share "No synopsis available."; studio `about?.slice(0, 200)` cuts mid-word; character/staff/artist are thin templates. One shared helper: strip markup, trim on a word boundary to ~155 chars with ellipsis, type-specific fallback when empty.
- **S4 Social tags.** Audit: og:image/twitter:image are relative (`/media/...`); `og:type` always `website`; `twitter:card` always `summary`; no `og:site_name`. Make image URLs absolute, add an `ogType` prop (anime `video.tv_show`/`video.movie`, manga `book`, people `profile`, song `music.song`, default `website`), `summary_large_image`, `og:site_name`, `og:image:alt`, `og:image:width`/`height`. Artist page og:image currently points to a staff image (`/media/staff/185/...` on `/artist/3631`) — use the artist's own image.
- **S5 Tabs (user decision: option A).** "cada tab con title y description propios y canonical a sí mismo. Ejemplo: 'Cowboy Bebop Characters & Voice Actors - AniDev'". Applies to all entity types with tabs; anime tabs stop canonicalizing to the overview. Canonical is built from the resolved entity URL, never `Astro.url.pathname`.
- **S6 Titles.** Audit: home title is just "AniDev"; entities are `{Name} - AniDev` with no type. Home gets a keyword title (e.g. `AniDev - Discover Anime, Manga & Anime Music`); entity titles carry type context, brand last, ≤ ~60 chars where possible.
- **S7 Trailing slash.** Audit: `/anime/1/cowboy-bebop/` returns 200 with no redirect. Trailing-slash variants of HTML pages 301 to the slash-less URL (not `/`, not `/api/**`, not `/media/**`).
- **S8 Infra errors are not 404.** Audit: music page `.catch(() => null)` → 404 on DB failure (`src/pages/music/[id]/[...slug].astro`); bare `/manga/:id` `catch { rewrite('/404') }`. Infra failure → 503 + `Retry-After`, as `resolveAnimePage` does; real not-found stays 404.
- **S9 Images and markup.** Audit: 33–42% of `<img>` without `alt`; `Picture.alt` optional; nested `<main>` on music and manga chapter pages. Make `alt` required (decorative images pass `alt=""` explicitly), fix nested `<main>`.
- **S10 OG images per tab.** User: "y tambien diseña las og images de cada pestaña que tenga sentido y que usen el logo". Generated 1200×630 PNG per entity and per tab where the tab has distinct content, using the AniDev logo (`public/favicon.svg` mark) and the site's editorial dark design tokens (brand blue accent, Kode Mono labels, Nunito Sans titles, hard shadow). Served from a cacheable route; the page's `og:image` points to it. Replaces the 451×512 `public/og-image.png` fallback with a 1200×630 branded default.
- Out of scope (infra, not code): `www.anidev.app` returns 200 instead of 301 to apex — report to user as a Cloudflare redirect rule.

## Tasks

| ID  | Specs                                                                                           | Route                                                   | Status                                         | Commit     |
| --- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------- | ---------- |
| T1  | S2 (overview URLs; tab URLs deferred; lastmod plumbing only — no table has an update timestamp) | delegated (parallel with T2)                            | done                                           | 81bb34be   |
| T2  | S10 (renderer + route + middleware wiring + samples)                                            | delegated (parallel with T1)                            | done (design awaiting user OK)                 | a52757dd   |
| T3  | S3, S4, S5, S6, S10 wiring                                                                      | delegated (after T2; touches layout + all entity pages) | done                                           | 3c53b608   |
| T4  | S1, S8, S9 (nested main)                                                                        | delegated (after T3; same pages)                        | done                                           | 3195ee18   |
| T5  | S7, S9 (Picture alt)                                                                            | delegated (after OG redesign; max 2 writers)            | done (alt gap source unknown, checked in gate) | 10d2cff5   |
| T2b | S10 redesign (L6)                                                                               | delegated                                               | done                                           | 0d5d60cb   |
| T6  | full gate + live checks                                                                         | delegated verifier                                      | done                                           | (this doc) |

Route evidence: T1 (seo domain + repositories) and T2 (new og-image unit + route + font assets) have disjoint edit surfaces and each needs several files → Writer trigger (a). T3/T4 share every entity page, so they run sequentially. Max 2 writers at a time (RAM limit).

Risk: T2 adds a dependency (satori, item 5) → its own commit. T5 trailing-slash middleware touches shared routing (item 3).

## Log

- L1 (2026-12-16, user): "Run `npx skills use "https://github.com/coreyhaines31/marketingskills" --skill "seo-audit"` and follow the generated skill instructions now." → then "Todo vamos a mejora el seo de la pagina".
- L2 (2026-12-16): audit done (3 read-only auditors: technical code, on-page code, live curl). Findings recorded in Engram "SEO audit anidev.app (2026-12-16)".
- L3 (2026-12-16, user): "y y tambien diseña las og images de cada pestaña que tenga sentido y que usen el logo" — "y" = option A for tabs (S5); adds S10.
- L4 (2026-12-16): T1 done. Unit 51 pass; integration vs local Postgres 13 pass: manga 50,655 / character 289,954 / staff 66,369 / studio 1,288 / magazine 1,148 / artist 14,521 / music 28,639 rows, every query < 400 ms. Gap: character provisional-name leak probe found no rows to probe. Prod `seo:sitemap:*` cache keeps the old index until TTL (1 h).
- L5 (2026-12-16): T2 done. satori 0.66.1 + sharp; fonts as static TTF instances inlined via `?inline`; cards cached in media disk cache (key `og:v1:*`); `/og/` session-free + loose media-hit ceiling + miss budget. Tests seo+middleware 219 pass. Real-data samples rendered OK. Character art soft (character media has a single source size). `astro build` not yet run (fonts `?inline` in server bundle unverified).
- L6 (2026-12-16, user, on OG samples): "Que el logo se mas grande , que sea mas dinamico y que tengas mas detalles e ilustraciones" → T2b redesign (bigger logo, tilted poster, halftone/speed lines, score badge, genre chips, tab-specific avatars/numerals, cache `og:v2`).
- L7 (2026-12-16): T3 done (3c53b608). Live check on dev :4350: every tab unique title/desc/self canonical, desc ≤155, og:image absolute per-tab card, summary_large_image; tests 2557 pass. Scheme: `{name} ({Type}) - AniDev` for anime/manga, `{name} - {Type} - AniDev` others, tabs `{name} {tab label} - AniDev`. noIndex pages drop canonical.
- L8 (2026-12-16): T2b redesign committed 0d5d60cb (cold avatar loads can time out: 3/5 faces on first render). T5 10d2cff5: trailing-slash middleware via `sequence.ts`; Picture.alt required, no component caller lacked alt. T4 3195ee18: JSON-LD @graph per page (ComicSeries for manga, Person for characters), music + bare manga 503. Incident: T4 writer ran `git stash` + pop (clean, nothing lost; pre-existing `autostash` left untouched). Follow-up: manga whose title slugifies to empty → bare `/manga/:id` is 404 (was redirect to `/manga/:id/`, which would now loop with S7); 9 such rows locally.
- L9 (2026-12-16): gate — check:types 0 errors; test 7084 pass / 292 skip; build OK (fonts inlined in a 433 KB server chunk); integration 287 pass, 1 fail = storage spec (MinIO not up, environmental). Live dev: trailing slash 301 keeps query, `/api/**` untouched; OG cards 200 image/png with public cache (characters card 700 KB — follow-up: JPEG/palette to shrink). Alt: 0 imgs without alt; the audit's 33–42% was Astro rendering `alt=""` as bare `alt`. Most poster imgs are decorative `alt=""` next to their visible title link (intentional). Not run: Bun-adapter preview build, e2e.
