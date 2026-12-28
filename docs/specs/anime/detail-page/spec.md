# anime/detail-page Specification

## Purpose

Define the `/anime/[malId]/[slug]` page and its tabs: the sections it
composes from the anime services, how it degrades when a source fails, and the
per-user list actions it exposes.

## Requirements

### Requirement: Canonical URL

The page SHALL resolve the anime by `malId` and permanently redirect (301) any
request whose slug is missing or stale to `/anime/{malId}/{slug}`, keeping the
tab segment (`/anime/1/old/staff` → `/anime/1/cowboy-bebop/staff`); an unknown
or invalid `malId` renders the 404 page.

### Requirement: Tabs as routes

The page SHALL offer the tabs Overview, Watch order, Episodes, Characters,
Staff, Music, Media and Related. The Watch order tab keeps the `timeline` URL
segment. Overview is `/anime/{malId}/{slug}`; every other tab is
`/anime/{malId}/{slug}/{tab}` and server-renders on a direct hit.

#### Scenario: Tab segments

- **WHEN** the segment is `overview` **THEN** the page redirects (301) to the
  bare URL
- **WHEN** the segment is unknown (or has extra segments) **THEN** the 404
  page renders
- **WHEN** the tab is known but its section has no data (failed or empty
  source) **THEN** the page redirects (302, the data may come back) to
  Overview

#### Scenario: Overview is a summary

- **WHEN** Overview renders
- **THEN** it shows, in order, the synopsis (Read more clamp), Watch order,
  trailer, 4 characters, 4 related works, 4 staff, up to 9 media items
  (trimmed to whole bento rows, without filter chips) and 4 openings/endings,
  each section with a "View all N" link to its tab when items were cut
- **AND** phones keep 2 related works
- **AND** characters, related works, staff and themes are one row of four, or
  two by two, sized by their container, never a horizontal scroller; staff and
  themes open as cards until the reader chooses the list view
- **AND** an anime with no section at all says so instead of leaving an empty
  column; nothing follows the last section

#### Scenario: Watch order

- **WHEN** the franchise has two or more titles
- **THEN** Overview draws the main path as the manga reading order does:
  numbered posters, the current title marked "Now viewing", and a "Full watch
  order · N" link (under the path on phones); a main path of a single title is
  followed by its side stories and alternatives, named by kind
- **AND** the Watch order tab lists every main title (year and season at the
  left, a repeated year printed once; above the row on phones) with its side
  stories and alternatives under it and the current title outlined
- **AND** a "Release / Story" toggle shows only when the two orders differ

#### Scenario: Full tabs

- **WHEN** another tab renders
- **THEN** it shows that section complete (every character, staff member,
  theme, media item and related work; staff and themes open as cards); hero and information card stay on every tab

#### Scenario: Character cards and dub languages

- **WHEN** a character card renders
- **THEN** its art holds the character and the voice actor split by a neutral
  diagonal, Japanese by default, with the character's name, the role and the
  voice actor's name (`+N` for the other dubs) below it
- **AND** the list view shows the voice actor's photo at the right
- **AND** a missing voice actor reads "Unknown" over the pixel star
- **WHEN** the Characters tab renders a cast voiced in more than one language
- **THEN** it offers one chip per dub language (Japanese first, then by
  characters voiced, each with its count); choosing one swaps every card to
  that language's voice actor, or "Unknown" when the character has none
- **AND** Overview shows the Japanese voices only, without the chips

#### Scenario: Openings and endings playlist

- **WHEN** the openings & endings list renders
- **THEN** each theme is a numbered playlist row: the song cover, the
  `OP n`/`ED n` badge with the song, its credited artists, one ghost icon
  button per store
  (Spotify, Apple Music, Amazon Music; from `sm`) and a play button
- **WHEN** a play button is pressed
- **THEN** the theme's audio preview plays and the button shows pause;
  pressing it again, or another row, stops it; an unavailable preview
  disables its button
- **WHEN** a song cover is requested (`/media/music/{id}/cover`)
- **THEN** it is the iTunes art of the theme's Apple Music track, else the
  Spotify oEmbed art of its Spotify track, else the first iTunes search hit
  for title and artist, else the media placeholder; found covers are cached
  7 days and misses 1 day
- **AND** alias credits of one artist (same MAL id, or an unlinked spelling of
  a linked artist) are shown once

#### Scenario: Full media gallery

- **WHEN** the Media tab renders
- **THEN** every asset of the anime is shown in one bento grid of mixed sizes
  (images download as they near the viewport), with filter chips "All · Posters · Backgrounds ·
  Banners · Art & logos · Videos" (only types present, each with its count);
  clear art, logos and icons are shown whole (`object-contain`), not cropped

### Requirement: Lazy tabs

The tab bar SHALL link to the tab URLs with `aria-current="page"` on the
active tab, list only tabs with data, and render nothing when only Overview
exists. With JavaScript, a plain click on a tab or "View all" link fetches
`/partials/anime/{malId}/{slug}/{tab}` (an Astro partial with only the panel
markup; `overview` is valid there; anything not renderable answers an empty
404/503), swaps the panel, caches it per tab, pushes the tab URL, handles
back/forward, focuses the panel heading and dispatches `anime:tab-swapped`
(`detail: { tab, panel }`) on `document`. A failed fetch falls back to a
normal navigation.

### Requirement: Composed sections

The page SHALL render a hero (banner, poster, title, Japanese title, a
`TYPE · SEASON YEAR · STATUS` line, score and rank), the tab bar and the
active tab panel (Synopsis, Characters & cast, Staff, Openings & endings,
Media gallery, Related), next to the information card. The content container
is capped at 100rem so large screens are used.

### Requirement: Information card

Anime, manga, character, staff, artist, studio and magazine pages SHALL show
one shared card (`InfoCard`, `@components/info-card`); songs have none. It is
made of groups (audience, art rows, facts, word lists, links) and draws only
known data: an empty group does not appear, and no card is drawn without any.
The anime card shows: Audience (members, score votes, popularity,
favorites), "Based on" (the source manga; without one, a Source fact),
Details (episodes and duration, aired window, rating, English, Japanese and
other titles), "Made by" (studios with logo, producers, licensors) and
genres, themes and demographic. Type, status and season stay in the hero.

#### Scenario: Beside the sections

- **WHEN** the viewport is `lg` or wider
- **THEN** the card sticks under the header with its own scroll, never taller
  than the screen nor than the column of sections beside it
- **AND** the scroll is a region named "Information details", a tab stop only
  while it overflows, and the wheel passes to the page at its ends
- **AND** below `lg` it is stacked under the sections with no inner scroll

#### Scenario: Unknown values are omitted

- **WHEN** a field is null, empty, `'Unknown'` or `0`
- **THEN** its row, card or word is not rendered

#### Scenario: Studio and genre links

- **WHEN** the card lists a company or a genre
- **THEN** it links to `/studio/{malId}/{slug}` or
  `/search/anime/genre-{slug}`

### Requirement: Degradation

The anime details and the full aggregate are required: when either is
unavailable the page answers 503 with the `ServiceUnavailable` view.
Characters, staff, media and related are secondary: a failure is logged and
only that section (and its tab) disappears. An empty source hides its section the
same way.

### Requirement: List actions

The hero SHALL show Watch Now, Add to list and an icon-only Share button, in
that order. Watch Now links to `/anime/:malId/:slug/watch`, the player route of
a later phase (404 until it ships).

#### Scenario: Signed-in visitor

- **WHEN** the visitor has a session
- **THEN** Add to list renders a status select and submits `PUT
  /api/user/lists` (`{ animeId, status }`); an existing entry shows
  `Update list` plus `Remove` (`DELETE /api/user/lists`); outcomes are
  announced in a live region and a failure reverts the optimistic state
- **AND** the response carries `Cache-Control: private, no-store`

#### Scenario: Anonymous visitor

- **WHEN** there is no session
- **THEN** activating Add to list reveals "Sign in to add this anime to your
  lists." without navigating (no login page exists yet)

### Requirement: Full details carry coverage fields

`GET /api/anime/{malId}/full` SHALL include `airedFrom`, `airedTo` (ISO-8601
or `null`), `duration`, `source`, `rank` (or `null`) and each producer's
`malId`. The cache key is `anime:full:v2:{malId}` so payloads cached before
these fields existed are never served.
