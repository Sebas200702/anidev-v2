## Purpose

Provides the featured-anime slides that open the home page: a themed random
sample of well-known titles that actually have the artwork a hero slide needs,
drawn anew on every request from a cached per-theme pool, served over a public
endpoint and rendered without requiring client JavaScript.

## ADDED Requirements

### Requirement: Only anime with complete hero artwork are featured

A slide SHALL be offered only for anime that have **both** a banner image and a
clear logo. Anime missing either asset MUST NOT appear, and the absence of any
eligible anime SHALL be a valid, empty result — never an error. Eligible anime
MUST also be well known (MyAnimeList popularity rank between 1 and a shared cap,
currently 1000; rank `0` means unranked and is excluded) and MUST pass the
parental `safe` floor (no adult ratings on the home page).

#### Scenario: Anime has banner and clear logo

- **WHEN** the featured slides are built and an anime has both required assets
- **THEN** that anime is eligible for a slide

#### Scenario: Anime has only one of the two assets

- **WHEN** an anime has a banner but no clear logo (or the reverse)
- **THEN** it is excluded from the featured slides

#### Scenario: No anime is eligible

- **WHEN** no anime in the catalog has both required assets
- **THEN** the featured slides resolve to an empty collection and consumers render
  without a hero instead of failing

### Requirement: Slides are a themed random draw, bounded in count

Each request SHALL draw a theme: one genre from a shared pool of broad, popular
genres (Action, Adventure, Comedy, Mystery, Drama, Fantasy, Romance, Sci-Fi,
Sports, Slice of Life, Supernatural, Suspense) and, with a 50 % chance, a
broadcast-year window (`2000–2012`, `2013–2019` or `2020–` open-ended,
inclusive). The theme's pool SHALL be its most popular eligible anime (a fixed
candidate count, currently 24). When a theme has fewer eligible anime than
slides, it SHALL be relaxed — first without the year window, then without the
genre — and the response SHALL describe the theme that actually produced the
pool. The slides SHALL be a random sample of that pool, capped at a fixed slide
count (currently 6) and kept in popularity order. The randomness source MUST be
injectable so tests are deterministic.

#### Scenario: Two reloads

- **WHEN** the featured slides are requested twice
- **THEN** each request draws its own theme and sample, so the slides usually
  differ

#### Scenario: Thin theme is relaxed

- **WHEN** a drawn genre and year window match fewer anime than the slide count
- **THEN** the pool is rebuilt without the window (and then without the genre)
  and the reported theme omits the dropped parts; with neither, the slides come
  from the plain popular pool

#### Scenario: More eligible anime than slots

- **WHEN** the theme's pool holds more anime than the configured slide count
- **THEN** a random subset of slide-count anime is returned, ordered most popular
  first

### Requirement: The slide kicker describes the theme

Each slide SHALL carry a kicker derived from the effective theme instead of a
trending position: `Popular {genre}`, plus the year window (`2013–2019`,
`2020–Now` when open), or `Popular now` when the draw fell back to plain
popularity.

#### Scenario: Genre and window drawn

- **WHEN** the effective theme is Romance with the `2013–2019` window
- **THEN** the kicker reads `Popular Romance` with the detail `2013–2019`

### Requirement: A slide carries everything needed to render it

Each slide SHALL expose the anime's identifier, title, banner URL, clear-logo URL,
synopsis, genres (each with a name and a link to browse that genre), score, year,
and season. Its "Watch now" action SHALL link to the anime's first episode
(`/anime/{malId}/episode/1`) and its "More info" action to the anime's detail
page (`/anime/{malId}`). Missing artwork SHALL be represented as an empty URL rather than a
broken one, and absent numeric values SHALL fall back to a defined default so the
payload always validates.

#### Scenario: Slide with complete data

- **WHEN** a slide is built for an anime with a synopsis, score, year, and genres
- **THEN** all of those fields are present, and the artwork URLs point at the
  application's own media pipeline rather than at an upstream host

#### Scenario: Slide with missing optional data

- **WHEN** an anime has no synopsis, no score, or no year
- **THEN** the slide carries an empty description and defaulted numerics instead of
  null values, and still validates

#### Scenario: Genre link

- **WHEN** a slide's genres are rendered
- **THEN** each genre links to a discovery view filtered by that genre

### Requirement: The same asset from several providers resolves deterministically

When an anime has the same artwork type from more than one upstream provider, the
slide SHALL pick one by a fixed source preference order, falling back to the first
available asset when no preferred source matches. Within a source, the asset
order of `anime/media` applies, so an English (then Japanese) logo is preferred
when its language is known.

#### Scenario: Multiple banners available

- **WHEN** an anime has banners from several providers
- **THEN** the highest-preference provider's banner is chosen, and the choice is
  stable across requests

#### Scenario: Only an unranked provider available

- **WHEN** none of the anime's assets come from a preferred provider
- **THEN** one of the available assets of that type is still used

### Requirement: Backgrounds without a printed title come first

The slide writes its own logo over the artwork, so the rotation SHALL draw only
from backgrounds with no language (no text on them) when the anime has any, and
SHALL use the ones with a language only when there is no other.

#### Scenario: Clean and titled backgrounds

- **WHEN** an anime has an English background and one without a language
- **THEN** only the one without a language is drawn

### Requirement: The candidate pool is cached per theme

Each theme's pool (its slides plus the criteria that actually built it, after
any relaxing) SHALL be served through a read-through cache under one global key
per theme (`anime:carousel:pool:g{genre}:y{from}-{to}`) with a medium
time-to-live. There SHALL be no per-user variant. Sampling SHALL run outside
the cache, so a warm cache still yields a new selection on every request.

#### Scenario: Cache hit

- **WHEN** a drawn theme's pool is cached
- **THEN** the pool is sampled without querying the database

#### Scenario: Cache miss

- **WHEN** no pool is cached for the drawn theme
- **THEN** the pool is computed (at most three eligibility queries plus two
  batched artwork/genre fan-outs), stored under the theme's key, and sampled

### Requirement: Featured slides are available over a public endpoint

The system SHALL expose a public read endpoint (`GET /api/anime/carousel`)
returning the featured slides in the standard response envelope, requiring no
session, with its request and response both schema-validated. The effective
theme SHALL be returned as `meta.theme` (`{ genre?, years?: { from, to? } }`,
`{}` for the plain popularity fallback).

#### Scenario: Anonymous request succeeds

- **WHEN** an unauthenticated client requests the featured slides endpoint
- **THEN** it receives `200` with the slides in the standard envelope

#### Scenario: Dependency failure

- **WHEN** the database or the cache fails while serving the endpoint
- **THEN** the client receives the standard error envelope with the corresponding
  infrastructure error code, not a raw stack trace

### Requirement: The home page supplies the slides; the carousel only renders them

The featured carousel SHALL be a presentational component that receives its slides
and theme as props. The home page route SHALL be the only place that loads them.
It SHALL load the slides first and then the other home sections, passing the
slides' anime ids so the feature blocks below do not repeat them, and SHALL
preload the first slide's banner and clear logo from `<head>` so the hero paints
complete on first load.

#### Scenario: Home page composes its data

- **WHEN** the home page is served
- **THEN** it loads the featured slides, then the home sections excluding the
  slides' anime, and passes each result down as props

#### Scenario: No slides available

- **WHEN** the featured slides resolve to an empty collection
- **THEN** the home page omits the carousel entirely and still renders its
  remaining sections

### Requirement: The carousel works before and without client JavaScript

Every slide SHALL be server-rendered, with the first slide visible on paint. Client
JavaScript SHALL only change which slide is shown; it MUST NOT be required to see
a slide.

#### Scenario: JavaScript disabled

- **WHEN** a user loads the home page with client scripting unavailable
- **THEN** the first slide is fully visible and its links and content are usable

#### Scenario: Manual navigation

- **WHEN** a user activates the next/previous controls or a slide indicator
- **THEN** the requested slide becomes visible, the indicators reflect the new
  position, and the inactive slides are hidden from assistive technology

### Requirement: Autoplay respects motion preferences and disposes itself

The carousel SHALL advance on its own only when more than one slide exists and the
user has not requested reduced motion. Manual navigation SHALL restart the
interval, and leaving the page SHALL release the interval and its listeners.

#### Scenario: Reduced motion requested

- **WHEN** the user's system requests reduced motion
- **THEN** the carousel does not auto-advance and remains fully navigable by hand

#### Scenario: Single slide

- **WHEN** only one slide exists
- **THEN** no autoplay interval is started

#### Scenario: Navigating away from the home page

- **WHEN** the user navigates to another page in the app
- **THEN** the carousel's interval and event listeners are released, so no timer
  from the previous page keeps running

### Requirement: Slide navigation sits on the banner's foot

On desktop, the slide navigation (short pill segments where the current one
stretches and fills, a slide counter, a secondary pause button, then the
previous/next pair) SHALL sit raised above the banner's foot, aligned to the
copy's margins, so the first home section can overlap that foot. On mobile the
navigation SHALL be story-style bars below the slide, closing the carousel, with
the counter and the pause button. Autoplay SHALL hold while the carousel is
hovered or focused or the user paused it, and resume with the time that was
left.

#### Scenario: Desktop layout

- **WHEN** the home page is viewed at a desktop width
- **THEN** the carousel controls sit above the banner's foot and the first home
  section overlaps the bottom of the carousel

#### Scenario: Paused by the user

- **WHEN** the user activates the pause button
- **THEN** the slide stops advancing and the progress fill freezes until the
  user resumes
