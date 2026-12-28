# people/characters Specification

## Purpose

Let clients open a character, see who voices it and where it appears.

## Requirements

### Requirement: Character search

The system SHALL serve `GET /api/characters` with a required `query`
(trimmed, 2–100 chars) matched against the character name or the title
(canonical, English, Japanese or synonym) of a non-adult anime the character
appears in. Results SHALL be
paginated (`page`, `limit` ≤ 100) and ordered by favorites (descending), then
MAL id.

#### Scenario: Search by partial name

- **WHEN** a client requests `/api/characters?query=lelouch`
- **THEN** the response lists matching characters with `malId`, `name`,
  `nameKanji`, `imageUrl` and `favorites`, plus `meta.total` and `meta.hasNext`

#### Scenario: Search by anime title

- **WHEN** a client requests `/api/characters?query=cowboy bebop`
- **THEN** the response lists the cast of the matching anime; the cast of an
  adult-rated anime is never matched through its title

#### Scenario: Missing or short query

- **WHEN** `query` is absent or has fewer than 2 characters
- **THEN** the API responds `400 VALIDATION_ERROR`

### Requirement: Character profile

The system SHALL serve `GET /api/characters/:malId` with:

- the name and the kanji name;
- the biography;
- gender, date of birth, blood type, height, weight, age and favorites;
- the portrait URL;
- the voice actors grouped by language (`staffId`, `name`, `imageUrl`).

The response SHALL be `404 CHARACTER_NOT_FOUND` when the id does not exist or
the character still has a provisional name.

#### Scenario: Character with Japanese and English voices

- **WHEN** a character has voice credits in two languages
- **THEN** `voiceActors` contains one group per language with its actors

#### Scenario: Provisional character

- **WHEN** the character's name is `Personaje <id>`
- **THEN** the API responds `404 CHARACTER_NOT_FOUND`

### Requirement: Character appearances

The system SHALL serve `GET /api/characters/:malId/appearances` with the anime
and manga where the character appears. Each entry SHALL have `medium`,
`malId`, `title`, `role` (`main | supporting | background`) and `imageUrl`.
The list SHALL be paginated, SHALL apply the `safe` parental floor, and SHALL
be ordered by role importance, then title.

#### Scenario: Role normalization

- **WHEN** the source stores the role as `MAIN` or `Main`
- **THEN** the API returns `role: "main"`

### Requirement: Character profile facts

The profile SHALL include `birthday`, stored as `YYYY-MM-DD`, `YYYY-MM`,
`YYYY` or `--MM-DD`. The page SHALL print the most informative value: a full date (birthday column
first, then date of birth), else a day without a year, else a year and month,
else a year. The biography's birthday line SHALL replace a partial column value
unless it says less, and the two SHALL never be merged.

#### Scenario: Birthday without a year

- **WHEN** the birthday is `--12-25`
- **THEN** the page prints `December 25`

### Requirement: Character media

The character page SHALL list every stored image of the character
on `/character/:malId/:slug/media`, with the anime and manga gallery and image viewer (no filter chips or tile
tags; each image is named a portrait),
served through `/media` and ordered by `priority`. Provider placeholders and
repeated pictures (the same URL, or the sizes and `?s=` variants of one
MyAnimeList file) SHALL appear once or not at all. Rows marked
`duplicate_of` SHALL be left out of the gallery and its count, while `/media`
URLs of the other images, the hero portrait included, do not change. The `Media` tab SHALL exist
only when at least one image remains; otherwise the URL behaves like any tab
without data (302 to Overview). Overview SHALL preview the gallery with a
"View all" link only from two images up. Title, card and canonical follow the
other entity tabs.

#### Scenario: One image

- **WHEN** the character has a single stored image
- **THEN** the page offers the `Media` tab and Overview shows no preview

#### Scenario: No image

- **WHEN** the character has no stored image and `/character/:malId/:slug/media` is requested
- **THEN** the response redirects (302) to Overview

### Requirement: Character page layout

The Overview tab SHALL list, in order, the profile prose, the voice actors, the
appearances and the media gallery, in card grids four wide on desktop, and end
there, with no closing call to action on any tab. From `lg` the information card
sits beside them; below it, the card follows the profile.

#### Scenario: Character with a profile on a phone

- **WHEN** the Overview is narrower than `lg`
- **THEN** the information card follows the profile and precedes the other
  sections, in the page's reading order

#### Scenario: Character without a profile

- **WHEN** the character has no profile prose
- **THEN** the information card follows the last section on a phone
