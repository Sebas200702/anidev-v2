# Site redesign

Bring the approved mockups into the code (enhanced, not replaced). Spec and
boards live outside the repository, in the handoff archive
`anidev-redesign.zip` (`site-redesign.md`, `boards/`, `illustrations/`,
`kit/`); unpack it and call the folder `$PACK`. Another session continues from
the first unchecked task below.

## Specs

`$PACK/site-redesign.md` S1-S15 is authoritative (then the board, then
`kit/overlay.css`, then `kit/KIT.md`). It is not copied here.

## Delivery

One `feat/redesign-tNN-*` branch and one DRAFT pull request per task, each
stacked on the previous one; T1 starts from `master` v0.79.0. Never merge,
never push `master`, never deploy. Commit and push after every work unit.
Commit messages carry no AI attribution (spec, "Tasks"). A part that needs an
owner decision is written in the PR and skipped.

## Tasks

- [x] T1 (S2) emblem and scene components, colour mapping, square icons, `/about` credit (PR #334)
- [x] T2 (S3, S4) section header and slider
- [x] T3 (S5) score corner, record arc, spines, radius, portrait people
- [x] T4 (S5) new song row in every view
- [x] T5 (S6) home
- [x] T6 (S7) anime detail and tabs, watch order, Grid/List
- [x] T7 (S7) manga detail, volumes, adaptation, reading order
- [x] T8 (S7) "Continue" in the hero button
- [x] T9 (S8) queue, "This…", "From the…", song page
- [x] T10 (S9) search and its landing
- [x] T11 (S10) characters, staff, artists, studios, magazines
- [x] T12 (S11) information, access, onboarding, preferences
- [x] T13 (S12) AniParty room and landing
- [x] T14 (S13) anime, manga and music landings
- [x] T15 (S14) calendar
- [x] T16 (S13) navigation links (merge only after T14 and T15)
- [x] T17 (S15) showcase and design system

## Log

- L1, user request verbatim: "necesito que implementes este rediseño al completo
  todas las vistass con todos los componentos que cambias, el mokup es la fuente
  de la verda si algo en el mokup es diferente cambialo, no te bloquees no
  preguntes solo sigue el mokup hasta terminar. [...] Implement the COMPLETE
  redesign: T1 to T17, in the document's order. I will be asleep, so do not wait
  for me and do not stop between tasks."
- L2, later messages from the user, verbatim: "listo ya sabes cualquier desicion
  la ekipeas o sigues los mukops ellos tiene la razon, hasta mañana".
- L3, environment: `pinned-fetch-families.test.ts` (IPv6) fails on untouched
  `master` in the cloud sandbox, which has no IPv6. Fonts from
  `fonts.google.com` are blocked there, so local screenshots inject the same
  families from `@fontsource-variable`.
- L4, T1: the page-local emblems (team, link, image, route, pages, invite,
  film) were taken from the boards, since the pack sprite does not hold them.
- L5, T2: home and player boards draw 26px section titles (`size="lg"`), the
  other boards keep 20px. The home wrapper widens each block by 48px from
  1100px so `content-visibility` does not clip the margin emblem.
- L6, T3: the boards clip the spine inside the rounded poster; S5 asks for it,
  so it is drawn on the cover frame. Studio logos lost the white plate (S5),
  although `Search-studios` still draws one; a transparent dark logo can read
  poorly on the dark surface. The search character card has no voice-actor
  thumbnail yet (the search payload has no VA image): T10 adds it.
- L7, T4: `SearchSongCard` is the new row (`styles/song-row.css`, container
  queries on the row, as in `Song-row`); the store bar and the phone bottom
  sheet are gone, stores sit in the ⋮ menu. Anime theme rows read "Opening 1" /
  "Eps 1-14"; artist and search rows show the anime title only (their data has
  no theme number or range). The search list view is one column, as boards
  draw it. A local Redis snapshot
  (`dump.rdb`) was committed from T1 on; T3 untracks it.
- L8, T5: home boards also draw a margin emblem and vertical word on the hero,
  a new hero rail (pause, previous, segments, next, "Next" preview), a brand
  search plane, plate captions and `band.css` (`data-band`, reusable by the
  player pages). Bands follow the on-screen order (every other section, the
  "continue" row excluded) because sections are shuffled and reorderable. The
  desktop boards omit the header's utility strip; the header was left alone
  (T16).
- L9, T6: every taxonomy (also dubbed-in, language and manga genres) is now a
  `TagGroup` with one tag glyph; `EntityTags` and the per-genre glyph map are
  gone. The Grid/List switch is `@components/view-switch` (search uses it too);
  complete tabs open on the layout the boards check (episodes, characters and
  related on grid; staff and music on list). The default layout comes first in
  the DOM. "Watch order" in the player is left to T9.
- L10, T7: chapters page by whole volumes (about 100 a page); pages are
  numbered from the newest volume in both orders, so oldest-first opens on the
  last page, as `Manga-chapters-oldest` draws. The adaptation draws ranges only
  for two or more cleanly paired lines, else the published text. Reading order
  drops a `manga_relation` row whose target id is also an anime unless the
  manga shares a title word. The resume card left with the chapter list; the
  hero button already says "Continue ch. N". The hydrating list now swaps in
  the server's own HTML instead of a client copy of the rows.
- L11, T8: the hero buttons hydrate on the client. Anime: newest of the
  account rows and the device entry, a finished episode moves to the next one.
  Manga: newest of the account's continue entry (written to the device so the
  reader opens on that page) and the device entry. The button keeps a minimum
  width from md up, so the longer label moves nothing.
- L12, T9: episode, chapter and song pages share `SectionHeading` blocks
  (`ItemContext` takes `code`, the "Show spoilers" button is gone). Watch
  order, reading order and the song's openings and endings are one `OrderPath`
  (`shape="disc"` for songs). Queue rows are larger in every queue (column,
  drawer, party). The episode anime card follows the approved `Episode-player`
  board (chips, sentence-case title); manga and artist cards keep the row.
  Neighbour cards from the live queue keep their queue labels ("Chapter").
- L13, T10: the landing takes its artwork from the first results of the
  matching catalog search (cached, same safety floor); the sample frame of
  "Search by image" is the banner of the best scored anime. The "All" groups
  use `SectionHeading`; character cards pin the voice actor (`searchAll:v5`).
  Both empty states use the pixel scene. The catalog result pages already
  matched their boards and were left alone.
- L14, T11: card grids of the entity pages are five columns on desktop with
  the Grid/List switch on detail tabs (`MediaRow` is the new list row). Voice
  actors are portrait cards and the tab opens on "All". Studio and magazine
  genres use the tag group with counts (`BarList` removed). A magazine without
  a logo writes its names on the hero instead of a series cover
  (`producerMagazinePage:v3`).
- L15, T12: pixel scenes replace the line drawings, the About poster wall and
  the no-results plate; login, register and onboarding done have their own.
  Preference pages carry the pixel section heading per page (and the disks and
  keys scenes). Onboarding steps need no change. The Docs, Privacy and Terms
  boards still draw older headings; the T2 headings stay.
- L16, T13: the white room-code ticket under the room is gone; the invitation
  (code cells, ticket machine, Copy link, Copy code) sits under the player and
  opens as a bottom sheet from the phone's header. The room's "This episode"
  and "From the anime" follow the player pages; neighbour cards pick from the
  queue. The lobby gained "Start with something" (every card opens the create
  dialog; it does not preselect a title), the three steps, roles with action
  icons and four questions. The door ticket has no board and was left as is.
- L17, T14: `/anime`, `/manga` and `/music` landings, each with its queries,
  cache versions, showcase entries and e2e. Edge cache: `/anime` 1 h (season
  and airing change), `/manga` and `/music` the catalog profile. Left out:
  "Full calendar" on Airing today (`/calendar` is T15, which must add it); no
  "Open a room" button, the landing boards draw none. "All readable" goes to
  `/search/manga` (no readable filter). Manga to anime pairs are matched by
  title. Menu links are T16.
- L18, T15: `/calendar` with week and season views; "Full calendar" added to
  Airing today. Decisions: "Episode N of M" only when an episode row aired that
  date; titles without a weekday are not in the week, without an hour they read
  "TBA"; manga dates are not shifted by zone and have no hour; weeks more than
  a year away are not listed; an unpinned week follows the viewer's local week
  in the browser; the chosen zone is kept in localStorage; the season weekday
  filter carries the viewer's offset as `tz`; `/calendar` and its season partial
  use the short HTML cache profile; the header menu link is T16.
- L19, T16: menu, footer and tab bar point to `/anime`, `/manga`, `/music` and
  `/calendar`; search pages of each catalog still mark their section current.
  AniParty is a profile-menu entry shown below `md` only (the desktop header
  already links it). The utility strip matches the boards, so it was not
  touched. Breadcrumbs and "Browse" buttons still go to the catalog search (not
  in the spec's file list).
- L20 (T17): `/showcase` loses its sidebar (chips by owner, finder, drawn
  previews) and the component page and `/design-system` follow their boards.
  Previews are drawn only for the components the board draws
  (`showcase/previews.ts`); every other entry is a text card.
- L21 (T17) pending, no finished board: previews of the other components; no
  entry for `search/continue-shelf`, `settings/profile-panel`,
  `user/onboarding-closing`, `user/onboarding-done`,
  `user/onboarding-verify-email` (and the page composites listed in
  `showcase/excluded.ts`). Design-system specimens use the registry fixtures,
  so they show placeholder art instead of the board's covers.
- L22: the user asked to compare everything with the mockups again, mockups
  ruling. All boards but the unfinished `Showcase-player*` were audited and the
  differences fixed on `feat/redesign-t18-mockup-fidelity`. Not rendered: the
  two verify-email boards (no SMTP) and the video stage while playing. Kept
  against the boards, pending the user's call: "Calendar" in header and footer
  (spec S13), Home's shared shell, "Watch together" hidden inside a room, the
  room's "Add to queue", the guest lock on Prefs security, the full pixel-art
  credit and privacy section 06.
