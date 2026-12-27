## Purpose

Documents the shipped music catalog read surface (public list and detail endpoints backed by PostgreSQL + Dragonfly, with validated envelopes and graceful degradation) as a committed capability.

## ADDED Requirements

### Requirement: Public music list endpoint

`GET /api/music` SHALL be public, validate its query (bounded `limit`, valid `type` values, pagination), return the standard envelope `{ data: { list, total }, status, meta }`, and serve cached reads with the stale-fallback semantics of `infrastructure/resilience`.

#### Scenario: List returns validated page

- **WHEN** a client requests `GET /api/music?limit=20`
- **THEN** the response is `200` with the envelope validated by the response schema and cached for the configured TTL

#### Scenario: Search by theme or anime title

- **WHEN** a client requests `GET /api/music?query=bebop`
- **THEN** the list holds the themes whose title matches and the themes of every non-adult anime whose title (canonical, English, Japanese or synonym) matches

#### Scenario: Out-of-range limit is rejected

- **WHEN** a client requests `GET /api/music?limit=100000`
- **THEN** the request fails validation with `400 VALIDATION_ERROR`

### Requirement: Public music detail endpoint

`GET /api/music/:id` SHALL validate the numeric id, return the mapped music detail (title, type, artists, versions/resolutions where present) in the standard envelope, and respond `404` with the domain's stable code when the id does not exist.

#### Scenario: Unknown music id is a typed 404

- **WHEN** a client requests `GET /api/music/999999`
- **THEN** the response is `404` with the music domain's not-found code and the standard envelope

#### Scenario: Malformed id is rejected before querying

- **WHEN** a client requests `GET /api/music/abc`
- **THEN** the request fails parameter validation with `400` and no database query runs

### Requirement: Popularity sort and release-era range on the music list

`GET /api/music` SHALL accept `sort=popularity` next to `relevance`, `year` and
`title`, ordering themes by the `members` of their most popular anime (unknown
last, ties broken by `id`), and an inclusive release-year range `yearFrom` /
`yearTo` applied to the year of the theme's anime (`anime_music` →
`anime.year`; `music.release_date` is not used), either end optional. `year`,
`sort=year` (newest first, themes without a dated anime last) and the artist
page's themes by year use the same anime year. `yearFrom` greater than `yearTo` SHALL be rejected with
`400 VALIDATION_ERROR`. Requests without these parameters SHALL behave exactly
as before.

#### Scenario: Most popular openings of an era

- **WHEN** a client requests `GET /api/music?type=OP&sort=popularity&yearFrom=2020`
- **THEN** only openings of anime from 2020 on are returned, those of the most
  popular anime first

#### Scenario: Inverted year range

- **WHEN** a client requests `GET /api/music?yearFrom=2020&yearTo=2010`
- **THEN** the response is `400 VALIDATION_ERROR` and no query runs

### Requirement: Artist profile and staff match

The artist page SHALL show the staff portrait, biography, birthday, voice roles
and staff page link only when the artist name equals a name or alias of the
staff row that `mal_id` points to (accents, case, punctuation, word order,
long-vowel romaji and a native-script gloss ignored). The artist's own `kind`,
`country`, `birthday`, formation date (as precise as `formed_precision`) and
links SHALL show only when present.

Artist search cards, the quick-search preview and the trending artist pick
SHALL apply the same rule to the staff portrait, without one query per card.
The artist's own image (`artist_media`, preferred by `priority`) SHALL come
before the staff portrait on the artist page, song page artist card, search
cards, quick-search preview and trending artist pick.

### Requirement: Artist media

The artist page SHALL list on `/artist/:id/:slug/media` the stored images of
the artist, followed by those of the staff person matched above, with each
picture shown once. It SHALL use the gallery and rules of the person media
section: `/media` URLs (`/media/artist/:id/...` for its own images), each image
named a portrait, a `Media` tab from one image and an Overview preview from two.

#### Scenario: No image

- **WHEN** neither the artist nor its matched person has an image and
  `/artist/:id/:slug/media` is requested
- **THEN** the response redirects (302) to Overview

### Requirement: Merged duplicate artists

An artist with `merged_into` SHALL be left out of lists, search, sitemap and
related blocks. Its page and tabs SHALL answer 301 to the same tab of the kept
artist, and its preview SHALL answer as the kept artist. A merge is followed one
hop only: a target that is itself merged is not followed.

### Requirement: Artist biography

The artist page SHALL show the artist's own biography (`artist.about`) with the
credit "From Wikipedia, CC BY-SA 4.0" linking to `artist.about_url`. Without
both a text and a web link it SHALL show the matched staff biography.
