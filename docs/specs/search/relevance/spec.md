## Purpose

Documents how free-text catalog searches order their results: by how closely
the result's name or title matches the query, never by a random or
popularity-only order. One shared SQL builder (`@lib/db/text-rank`) ranks
every search behind `GET /api/search?q=&type=` and the list endpoints that
share its repositories.

## Requirements

### Requirement: Results are ordered by match closeness

Every text search (anime, manga, music, artists, staff, studios, magazines)
SHALL order its results by **match tier** first, comparing the query
case- and accent-insensitively:

| Tier | Meaning                                                                                                         |
| ---- | --------------------------------------------------------------------------------------------------------------- |
| 0    | The text equals the query, or has exactly the query's words in any order ("Hanazawa, Kana" for `kana hanazawa`) |
| 1    | Every query word is a whole word of the text                                                                    |
| 2    | Every query word starts a word of the text                                                                      |
| 3    | The text merely contains the query                                                                              |
| 4    | The row was found only indirectly (a theme found through its anime's title)                                     |

Words are split on whitespace, commas and punctuation. A row with several
titles (anime: title, English, Japanese, synonyms; manga: the same) takes its
best tier across them. Within a tier, results SHALL be ordered by popularity
(anime/manga `members`; a theme by its most popular anime's `members`; an
artist by visible songs; a person by voice + anime staff credits; a studio or
magazine by works), then `pg_trgm` similarity of the title columns, then
shorter text, then id. Filters and totals are unchanged by the ordering,
except that a person's name matches every query word in any order. An
explicit non-relevance sort (`score`, `year`, `title`, `popularity`) still
wins.

### Requirement: The query and the stored text are folded alike

Every text search filter (anime, manga, music, artists, staff, characters,
studios, magazines, producers, published playlists) SHALL compare the
**folded** query with the **folded** stored text, never the folded query with
the raw column. Folding (JS `foldSearchText`, SQL `search_fold()`, migration
`0038_search_fold`) composes the text (NFC), maps accented Latin letters to
plain ones, lower-cases it, drops apostrophes and turns every run of spaces,
punctuation and symbols into one space. The trigram indexes of the searched
columns are built on `search_fold(column)`, so the match stays index-backed.
`%`, `_` and `\` are separators, so they never act as `LIKE` wildcards. A query
that folds to nothing (`!!!`) falls back to a raw, escaped `ILIKE`.

#### Scenario: Accents and punctuation on either side

- **WHEN** a client searches `pokemon`, `POKÉMON` or `pokémon:`
- **THEN** each finds "Pokémon" and "Pokemon" alike
- **WHEN** a client searches `re zero` or `hells paradise`
- **THEN** "Re:Zero" and "Hell's Paradise" match

#### Scenario: Exact title first

- **WHEN** a client requests `GET /api/search?q=naruto&type=anime`
- **THEN** "Naruto" (and anime with an exact synonym) lead, followed by titles
  holding "naruto" as a whole word, most popular first

#### Scenario: Any word order for people

- **WHEN** a client requests `GET /api/search?q=kana%20hanazawa&type=staff`
- **THEN** "Hanazawa, Kana" is listed first

#### Scenario: Indirect hits last

- **WHEN** a client requests `GET /api/search?q=yuusha&type=music`
- **THEN** themes titled "Yuusha" lead, and themes found only through an
  anime title come after every theme whose own title matches

### Requirement: Cached pages follow the ordering rule

Search result caches SHALL be versioned so pages ranked by an earlier rule are
never served after the rule changes (`anime:list:v2`, `manga:list:v2`,
`music:list:v3`, `music:artist-search:v2`, `people:person:search:v2`,
`producer:list:search:v2`).

### Requirement: One request searches every catalog

`GET /api/search/all?q=&limit=` (public, `limit` 1–10, default 2) SHALL answer
with one group per catalog — anime, manga, music, characters, artists, staff,
studios, magazines, in that order — each `{ type, list, total, error }`, where
`list` holds the first `limit` cards of `GET /api/search` for that type (same
card shapes, same ordering) and `total` its total. The catalogs run
server-side at most four at a time (each holds a page and a count query), so
one request never takes more than 8 of the 10 pooled connections. A catalog
that fails SHALL come back as `{ list: [], total: 0, error: true }` instead of
failing the response; such an answer is not cached. Every catalog
returns an empty list (not an error) below the 3-character minimum. The answer is cached
under `search:all:v1` for the catalog-search TTL. The quick-search All tab
makes this one request instead of one per catalog.

The answer SHALL end with one additive section `{ type: "playlists", list,
total, error }` of **published** playlists only (never unlisted or private):
the `limit` best name matches, re-ranked exact › prefix › word › contains over
the 30 most-liked matches (`total` is capped at that window). It is read live
(not cached, so an unpublished playlist vanishes at once) and, if it fails,
comes back as `{ list: [], total: 0, error: true }` without failing the
response. The eight catalog groups are unchanged; consumers that ignore an
unknown `type` keep working.

#### Scenario: One catalog down

- **WHEN** the music search fails during `GET /api/search/all?q=frieren`
- **THEN** the response is `200` with every other catalog filled and
  `{ type: "music", list: [], total: 0, error: true }`
