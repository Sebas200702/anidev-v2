# anime/detail-page Specification

## Purpose

Define the `/anime/[malId]/[slug]` page: the sections it composes from the
anime services, how it degrades when a source fails, and the per-user list
actions it exposes.

## Requirements

### Requirement: Canonical URL

The page SHALL resolve the anime by `malId` and permanently redirect (301) any
request whose slug is missing or stale to `/anime/{malId}/{slug}`; an unknown
or invalid `malId` renders the 404 page.

### Requirement: Composed sections

The page SHALL render a hero (banner, poster, title, Japanese title, a
`TYPE · SEASON YEAR · STATUS` line, score and rank), an anchor section nav,
and the sections Synopsis, Characters & cast, Staff, Openings & endings, Media
gallery and Related, next to an Information aside (type, episodes and
duration, status, aired window, season, studios, source, rating), genre and
theme chips, and Track progress. From `lg` the aside is sticky.

#### Scenario: Unknown values are omitted

- **WHEN** a field is null, empty, `'Unknown'` or `0`
- **THEN** its Information row is not rendered

#### Scenario: Studio and genre links

- **WHEN** the aside lists a studio or a genre
- **THEN** it links to `/search?producer={malId}` or `/search?genre={malId}`

### Requirement: Degradation

The anime details and the full aggregate are required: when either is
unavailable the page answers 503 with the `ServiceUnavailable` view.
Characters, staff and media are secondary: a failure is logged and only that
section (and its nav link) disappears. An empty source hides its section the
same way.

### Requirement: List actions

The hero SHALL show Add to list and an icon-only Share button. "Watch now" is
not rendered until a player route exists.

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

#### Scenario: Track progress

- **WHEN** the anime is in one of the visitor's lists
- **THEN** Track progress shows completed episodes over the total; otherwise
  it shows an empty bar and "Add it to a list to start tracking episodes."

### Requirement: Full details carry coverage fields

`GET /api/anime/{malId}/full` SHALL include `airedFrom`, `airedTo` (ISO-8601
or `null`), `duration`, `source`, `rank` (or `null`) and each producer's
`malId`. The cache key is `anime:full:v2:{malId}` so payloads cached before
these fields existed are never served.
