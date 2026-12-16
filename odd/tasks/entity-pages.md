# Entity pages — manga, character, staff/voice actor, artist, studio, magazine

Objective: one shared layout (`EntityPage`, from the anime detail page) and a detail page per catalog entity, with real data from the local DB.
Branch: `fix/media-logo-fallback` (uncommitted work, not yet split) · Delivery: ask-on-risk · Runner: Vitest (`bun run test`), gate `format → check → check:types → test → build`.

## Specs

- **S1 — Layout from the anime page.** "bueno ahora con base a esta pestaña de anime has los mockups para las otras que te mecione anteriormente" → "aplicalo crea el layout y crea las paginas". One shared layout (hero, tab bar, content column, aside with vertical divider, `.page-gutter` spacing) used by every entity page.
- **S2 — Pages.** Manga, characters, staff (voice actor included: "me falto voice actor"), artists, studios and magazines get their own page, built from the mockups at the design canvas (https://claude.ai/artifact/QN63QSRQpCKbEwed4xf395; sources in the session scratchpad `mock/project/*.dc.html`).
- **S3 — Real data.** "usa datos reales de la base de datos local": every figure and list comes from the local DB, never invented; unknown values (0, blank, Unknown) are left out.

## Tasks

- [x] T1 — S1 — shared `src/shared/components/entity-page/` (EntityPage, hero, tabs, section, info, tags, bar list, column chart) + helper tests · route: inline
- [x] T2 — S2, S3 — manga, studio, magazine pages (manga + producer domains) · route: delegated writer A
- [x] T3 — S2, S3 — character and staff pages; one person page serves staff and voice actors (people domain) · route: delegated writer B
- [x] T4 — S2, S3 — artist page, incl. the missing artist detail service (music domain) · route: delegated writer C
- [ ] T5 — S1–S3 — parent seam check: gate done (format, check, types, test 3968, build OK); browser pass pending · route: inline

## Log

- **L1 (2026-12-12):** "aplicalo crea el layout y crea las paginas" (after the mockups for manga, character, staff, voice actor, artist, studio and magazine).
- **L2:** Backends found: API routes and services exist for manga (full), characters (appearances), people (credits, voices, music) and producers (anime, manga); artists have only search, so T4 adds the detail service.
- **L3 (data finding):** `producer` ids are shared between studios and magazines (mal 2 = Kyoto Animation and Young Animal; 1209 = Shounen Jump+ and Studio A-CAT), and `manga_relation` sometimes points at anime ids. Pages must not show the wrong namesake.
