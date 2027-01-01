# List loading: one preference, one page size

Objective: every list that loads in parts behaves the same, the person chooses how (pages, show more, infinite scroll), and every part has 24 items.
Branch: `feat/list-loading-preference` from `master`. Tests: `bun run test`.

## Specs

- **S1 — Request.** User: "quiero hacer que esto sea una preferencia configurable, que la ap permita ambos metod ifinite  scroll paginacion y show more y estandarizar los tamaños de carga de las cosa unas tiene 100 otras 5o otras 20 y tambien de las cargas diferidas en toda la app".
- **S2 — Preference.** `site.lists.loading`: `pages` (default, user: "Paginación"), `more`, `scroll`. One global setting on `/preferences`, synced with the account. No per-list switch.
- **S3 — Size.** "24 en todo": every visible list loads 24 items per part. News is 1 lead + 24. Public API defaults and the player's internal queue windows do not change (assumption, stated in the option the user picked).
- **S4 — Scope.** "todo lo que cargue por partes en la appp, Episodios de anime, Capítulos de manga, Cargas diferidas": search, image search, anime cast, anime episodes (no longer capped at 100), studio and magazine works, news, artist tabs, people and character tabs, manga chapters, calendar season, and deferred loads.
- **S5 — Server.** Public HTML is edge cached and cannot read the preference: the server renders page N with real page links (works without JavaScript, crawlable). The client applies `more` and `scroll` by fetching the next page URL and appending its items. A failed fetch leaves the page links usable.
- **S6 — Deferred loads.** Tabs, panels and appended parts show the same skeleton, and the same error with retry.
- **S7 — Back (assumption).** Returning to a list in `more` or `scroll` mode loads again the parts that were shown, so the scroll position holds.

- **S8** — "tambienfalta permitir el ordenamiento en los capitulos de aime y manga"
- **S9** — "que puedas cambiar los tamaños de todas entre 12 24 y 48 defecto 24"
- **S10** — "deberia esistir esa misma regla para los titulos, pero tambien deberia haber cache para las verciones de 12 y 48"

## Tasks

- T1 (S2) preference row, boot attribute `data-list-loading`, CSP hash, translations.
- T2 (S5, S7) shared pagination component and list feed client.
- T3 (S3, S4) move the existing paged lists to T2 at 24.
- T4 (S3, S4) anime episodes, manga chapters, calendar season.
- T5 (S6) deferred loads.
- T6 gate, spec in `docs/specs/frontend/`, `AGENTS.md` note.

## Log

- L1 User: "vamos a corregir una cosa y es que en pestañas que cargan por secciones no se esta estandarizado una forma en algunas partes es por scroll infinito en otras es por paginacion en otras e con un boton show more asi que quiero hacer que esto sea una preferencia configurable, que la ap permita ambos metod ifinite  scroll paginacion y show more y estandarizar los tamaños de carga de las cosa unas tiene 100 otras 5o otras 20 y tambien de las cargas diferidas en toda la app"
- L2 Decisions: default "Paginación"; size "24 en todo"; scope all partial lists; one global preference.
- L3 Engram mirror skipped: no Engram tool in this session.
- L4 User: "tambienfalta permitir el ordenamiento en los capitulos de aime y manga". Manga chapters already had newest/oldest; anime episodes get `?order=newest` (S8).
- L5 User: "que puedas cambiar los tamaños de todas entre 12 24 y 48 defecto 24". Replaces the fixed size of S3: `site.lists.size` 12 | 24 (default) | 48 (S9). The server takes `?size=`; the client applies the preference.
- **L6** (2027-01-01): User chose the cookie ("dale con la cookie"): the server draws the chosen size, no jump.
- **L7** (2027-01-01): Title language follows the same rule and variants are edge cached (S10). Free and Pro cannot key the cache on a cookie, so a Cloudflare rewrite rule adds `?_view=` (`docs/runbooks/view-variants-cache.md`, not tried on the zone). Titles are rewritten in the middleware with `HTMLRewriter`, which keeps streaming on Bun 1.5.
- **L8** (2027-01-01): Gate green (check, check:types, 16029 tests, build). Browser under `astro dev`: 12 items and English titles drawn by the server. Not verified: the built server with `?_view=`, E2E.
- **L9** (2027-01-01): User: "pruebalo, tu controlando el navegador y luego haces el e2e pr y push". Browser on the built server: sizes, variants with `?_view=`, show more, infinite scroll, episode and manga order, season, title language. Fixed: Back lost the scroll position in `scroll` mode. Not checked in the browser: news (no local articles). Integration 547 pass; E2E passes with party specs flaky under load.
- **L10** Open: T5 / S6 covers appended parts only; tabs and panels keep their previous loading and error states.

