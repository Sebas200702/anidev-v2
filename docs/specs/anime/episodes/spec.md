# anime/episodes Specification

## Purpose

Expose the per-anime episode catalog (number, title, duration, air date and
synopsis) read-only over the public API, independent of streaming sources.

## Requirements

### Requirement: Paginated episode list per anime

The system SHALL serve `GET /api/anime/:malId/episodes` returning the anime's
episodes ordered by episode number ascending, paginated by `page` (1–10 000,
default 1) and `limit` (1–100, default 24). Each item SHALL include `id`,
`number`, `title`, `duration`, `aired`, an `imageUrl` thumbnail link and its
`altImageText`; the response meta SHALL include
`page`, `limit`, `total` and `hasNext`.

#### Scenario: First page of a series

- **WHEN** a client requests `/api/anime/1/episodes?limit=2`
- **THEN** the response is `200` with the episodes numbered 1 and 2 in order,
  `meta.total` equal to the anime's episode count and `meta.hasNext` true when
  more episodes exist

#### Scenario: Page past the end

- **WHEN** a client requests a page beyond the last episode of an existing
  anime
- **THEN** the response is `200` with an empty list and `meta.hasNext` false

#### Scenario: Invalid pagination

- **WHEN** `page` or `limit` is outside its range or not an integer
- **THEN** the response is `400 VALIDATION_ERROR`

### Requirement: Episode detail

The system SHALL serve `GET /api/anime/:malId/episodes/:number` returning one
episode with `id`, `number`, `title`, `synopsis`, `duration`, `aired`,
`imageUrl` and `altImageText`.

#### Scenario: Existing episode

- **WHEN** a client requests an episode number that exists for the anime
- **THEN** the response is `200` with that episode, including its synopsis

#### Scenario: Missing episode of an existing anime

- **WHEN** the anime exists but has no episode with that number
- **THEN** the response is `404 EPISODE_NOT_FOUND`

### Requirement: Unreleased episodes cannot be played

List items and the episode detail SHALL carry `release`:
`{ airsAt, isEstimated, isDayKnown }`, or `null` when nothing holds the episode
back. It is data, never a "released now" flag: clients compare `airsAt` with
now (`null` `airsAt` = unreleased without a date). In order:

1. Own date: that day at the broadcast hour in Japan, 00:00 JST without one. A
   `Finished Airing` anime dated more than 60 days after its end is released.
2. `Not yet aired`: the premiere; `isDayKnown: false` when only its month or
   year is confirmed.
3. `Currently Airing` with a known broadcast day: weekly after the closest
   dated episode below it (else after the premiere), never later than a higher
   dated one; `isEstimated: true`.
4. Anything else is released.

The detail and playback endpoints SHALL answer `403 EPISODE_NOT_AIRED` for an
unreleased episode and start no source search.

#### Scenario: Episode dated tomorrow

- **WHEN** a client requests the playback of an episode that airs tomorrow
- **THEN** the response is `403 EPISODE_NOT_AIRED`

### Requirement: Primary-first source hydration

The episode detail SHALL carry `playbackPending`. When the episode has no
stored sources the server SHALL wait for the provider service's primary
source (`mode: 'first'`) for at most 6000 ms; past that it SHALL answer with
the playback it has and `playbackPending: true`. `playbackPending` SHALL also
be `true` while the provider service reports an incomplete resolve (Redis
flag `src-pending:{episodeId}`, set when a refresh starts, TTL 30 s, cleared when the scraper settles complete). When stored sources exist, the
background re-resolve on page load SHALL run at most once per 300 s per
episode across instances (Redis `src-refresh-cd:{episodeId}`, `SET NX`);
the lazy refresh (no sources) and `?refresh=1` SHALL NOT be gated. The
playback endpoint (`GET /api/anime/:malId/episodes/:n/playback`) SHALL also start
a cooldown-gated resolve when the episode has no sources and none is pending,
answering at once with `pending: true` without waiting for it (edge-cached pages never reach the app, so the page
render cannot be the only trigger).

#### Scenario: Slow primary source

- **WHEN** an episode has no sources and the provider service takes longer
  than 6000 ms
- **THEN** the episode detail is `200` with empty playback and
  `playbackPending: true`

#### Scenario: Repeated page loads

- **WHEN** an episode with stored sources is loaded twice within 300 s
- **THEN** the provider service is asked to re-resolve it only once

### Requirement: Episode playback polling endpoint

The system SHALL serve `GET /api/anime/:malId/episodes/:number/playback`
returning `{ playback, pending }` — the freshly signed `sub`/`dub` sources,
subtitles and languages plus whether slower providers still hydrate. It SHALL
use no metadata cache, SHALL NOT trigger a provider refresh and SHALL send
`Cache-Control: no-store`.

#### Scenario: Hydrating episode

- **WHEN** a client requests the playback of an episode whose resolve is
  incomplete
- **THEN** the response is `200` with `data.pending` true and the sources
  stored so far

#### Scenario: Unknown episode

- **WHEN** the anime or the episode does not exist
- **THEN** the response is `404 ANIME_NOT_FOUND` or `404 EPISODE_NOT_FOUND`;
  invalid params answer `400 VALIDATION_ERROR`

### Requirement: Every episode links an image with alt text

Each episode payload SHALL carry `imageUrl` pointing at
`/media/episode/{id}/thumbnail` and a non-empty `altImageText`
(`Image for Episode {number}: {title}`). The link SHALL resolve to an image
even before thumbnails are ingested (the media placeholder).

#### Scenario: Thumbnail not yet ingested

- **WHEN** a client follows an episode `imageUrl` and no thumbnail is stored
- **THEN** the response is `200` with an image (the placeholder)

### Requirement: Unknown anime is not found

Both episode routes SHALL respond `404 ANIME_NOT_FOUND` when no anime exists
for `malId`, and SHALL NOT report it as an empty list.

#### Scenario: Unknown anime list

- **WHEN** a client requests episodes for a MAL id with no anime row
- **THEN** the response is `404 ANIME_NOT_FOUND`

### Requirement: Cached and stale-tolerant reads

Episode reads SHALL be cached in Dragonfly and, when the database is
unavailable, SHALL serve the last known payload flagged stale instead of
failing; not-found outcomes SHALL NOT be cached.

#### Scenario: Database outage with a warm stale copy

- **WHEN** the database fails and a stale copy exists for the requested page
- **THEN** the response is `200` with that payload and `meta.stale` true
