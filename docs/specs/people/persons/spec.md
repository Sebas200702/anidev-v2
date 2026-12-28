# people/persons Specification

## Purpose

Let clients open a person (voice actor, staff member, author, musician) and
browse everything they took part in.

## Requirements

### Requirement: Person search

The system SHALL serve `GET /api/people` with a required `query` (trimmed,
2–100 chars) matched against the person's name: every word of the query, in
any order. Results SHALL be paginated and ordered by match closeness, then
credits (see `search/relevance`), then MAL id.

#### Scenario: Search by family name

- **WHEN** a client requests `/api/people?query=kanno`
- **THEN** matching people are listed with `malId`, `name`, `imageUrl` and
  `favorites`

### Requirement: Person profile

The system SHALL serve `GET /api/people/:malId` with:

- name, given name and family name;
- birthday, gender, biography and favorites;
- the portrait URL;
- `counts` of voice roles, anime credits, manga credits and music themes.

The response SHALL be `404 PERSON_NOT_FOUND` when the id does not exist.

#### Scenario: Composer who also performs themes

- **WHEN** a person is linked to a music artist by MAL id
- **THEN** `counts.music` is the number of themes credited to that artist

### Requirement: Voice roles

The system SHALL serve `GET /api/people/:malId/voices`. It lists the
characters the person voices, each with its language and the anime where that
character appears, in a paginated list. An optional `language` filter SHALL
keep only that language.

#### Scenario: Japanese roles only

- **WHEN** a client requests `/api/people/<id>/voices?language=Japanese`
- **THEN** only Japanese voice credits are returned

### Requirement: Staff credits

The system SHALL serve `GET /api/people/:malId/credits?medium=anime|manga`.
It lists the works the person worked on, with every position held on each
work, in a paginated list with the `safe` parental floor applied.

#### Scenario: Director and storyboard on the same anime

- **WHEN** a person holds two positions on one anime
- **THEN** the anime appears once with both positions in `positions`

### Requirement: Music themes

The system SHALL serve `GET /api/people/:malId/music` with the OP/ED themes
credited to the music artist that has the person's MAL id, as music cards in
a paginated list.

#### Scenario: Person without artist link

- **WHEN** no artist has the person's MAL id
- **THEN** the response is `200` with an empty list

### Requirement: Person profile fields and links

The profile SHALL include `birthplace`, `bloodType`, `height` (cm) and `links`.
The page SHALL show each only when present, in place of the matching biography
line, and SHALL render only absolute `http(s)` links, with
`rel="noopener noreferrer"`.

### Requirement: Person media

The person page SHALL list every stored image of the person (voice actors included)
on `/staff/:malId/:slug/media`, with the anime and manga gallery and image viewer (no filter chips or tile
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

- **WHEN** the person has a single stored image
- **THEN** the page offers the `Media` tab and Overview shows no preview

#### Scenario: No image

- **WHEN** the person has no stored image and `/staff/:malId/:slug/media` is requested
- **THEN** the response redirects (302) to Overview

### Requirement: Career facts and TMDB fill

The person page SHALL show the stored career facts and external ids, and nothing
for an unknown field. TMDB details (`person_tmdb`) SHALL only fill what our own
data misses, SHALL be read by the staff and artist pages alone, only from rows
fetched less than 178 days ago, never cached in Dragonfly, and SHALL be credited.

### Requirement: Awards

The staff and artist pages SHALL show awards as one card per awarding body, with
its categories below the name and a `×N` mark for several wins. Bodies with the
most wins come first, then the most recent year. Each known win adds a line
(year, work; a credited work links to its page), three per category before
"+N more". A stored entry that does not parse is left out. A name that
cannot be split clearly stays whole as the card title. Two rows show; the rest
open with "Read more". The section count is the number of awards.

### Requirement: Notable works

The staff page SHALL show a notable work as a poster card only when its name
matches a title or synonym of an anime or manga the person is credited on or
voiced in, under the adult filter of the credits. Among several matches the
main role wins, then popularity; a tie stays a chip. Cards order by
popularity; the other names are plain chips; the count is the total.

### Requirement: People without a picture

Staff, authors, artists and groups without a picture, or with one that fails to
load, SHALL show their initials (`/media/...?fallback=none` answers 404 instead
of a placeholder). Characters and works keep their placeholder.

### Requirement: Credit of an X portrait

A person page whose portrait comes from X SHALL say "Profile picture from X",
linking to the stored X link, and say nothing without one.

### Requirement: Person page layout

The person page SHALL use the layout of the character page: the biography leads,
the information card sits beside the sections from `lg` and follows the
biography below it, card grids are four wide on desktop, and no tab ends in a
closing call to action. The information card SHALL state the number of songs of
a person who has any.

The artist page does the same: its About leads on the Overview.

#### Scenario: Musician who is also staff

- **WHEN** `counts.music` is above zero
- **THEN** the card's details show `Songs` with that number
