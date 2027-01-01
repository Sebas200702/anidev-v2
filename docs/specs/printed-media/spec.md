# printed-media Specification

## Purpose

Catálogo de obras impresas (manga, novela, one-shot) y fichas de personaje
completas: el dominio que hoy no existe en el catálogo y que la app necesita
para cubrir "anime **y manga**" y las fichas de personajes/seiyuus (Fase 6).

## Requirements

### Requirement: Printed media catalog

The system SHALL expose the printed-media catalog (`manga` table) keyed by
MyAnimeList id, discriminated by `type` (`manga`, `novel`, `one_shot`, `doujin`,
`manhwa`, `manhua`), with synopsis, chapter/volume counts, publication window,
serialization, origin, score, popularity and cover artwork.

#### Scenario: Listing printed media

- **WHEN** a client requests the printed-media list with filters and pagination
- **THEN** the response returns the matching works with their type, titles,
  artwork and catalog metadata

#### Scenario: Work detail

- **WHEN** a client requests a work by its MyAnimeList id
- **THEN** the response returns the work with its taxonomy, cast, staff,
  publisher, related works and external links

#### Scenario: Extended work detail

- **WHEN** a client requests `GET /api/manga/:malId/full`
- **THEN** the response nests the taxonomy as `{ malId, name }`, lists every
  title (main, english, japanese, synonyms) and groups the related works by
  relation type

#### Scenario: Catalog search by type

- **WHEN** a client requests `GET /api/search?q=<term>&type=manga`
- **THEN** the response returns the printed works whose title or synonyms
  match the term, with the searched type in `meta.type` (default `anime`);
  `type=music` matches theme titles and `type=characters` character names
  (at least 2 characters); both also match the title of a non-adult anime
  they belong to, so an anime title lists its themes or its cast

#### Scenario: Unknown work

- **WHEN** a client requests an id that does not exist
- **THEN** the API responds `404` with the standard error envelope

### Requirement: Shared entities across media types

The system SHALL link printed media to the same taxonomy, staff, character and
publisher entities used by the anime domain, so the same person is a single
record regardless of the medium.

#### Scenario: Author also voices an anime

- **WHEN** an author of a manga and a voice actor of an anime are the same
  person
- **THEN** both media reference the same staff row and can be cross-linked

### Requirement: Complete cast

The system SHALL store the complete cast of an anime, not only the entries
shown on the source's summary page, with the character role and the voice
actors.

#### Scenario: Long series with a large cast

- **WHEN** an anime has more characters than the source's summary page lists
- **THEN** every character is stored with its role and voice actor

#### Scenario: Provisional character names

- **WHEN** a character still carries the provisional scraper name
  `Personaje <id>`
- **THEN** it is left out of every cast returned by the API

#### Scenario: Character profile

- **WHEN** a character's profile is requested
- **THEN** it exposes the name, native name, biography, portrait and the media
  it appears in

### Requirement: External links

The system SHALL store the official sites, wikis and social profiles linked
from a catalog entry, with the site, the URL and its kind.

#### Scenario: Entry with official site and wiki

- **WHEN** a work links to an official site and to a wiki
- **THEN** both links are stored and returned by the detail endpoint

## MODIFIED Requirements

### Requirement: Catalog search

The search index SHALL cover printed media as well as anime, and the search
API SHALL accept a media-type filter.

#### Scenario: Searching for a manga title

- **WHEN** a client searches for a title that only exists as printed media
- **THEN** the manga is returned, tagged with its type

#### Scenario: Filtering by media type

- **WHEN** a client filters by `type=manga`
- **THEN** only printed media are returned

## ADDED Requirements

### Requirement: Popularity sort and year range on the manga list

`GET /api/manga` SHALL accept `sort=popularity` next to `score`, `year` and
`title` (ordering by MyAnimeList `members`, honouring `order`, unknown last,
ties broken by `malId`) and an inclusive publication-year range `yearFrom` /
`yearTo` (same bounds as `year`, either end optional). `yearFrom` greater than
`yearTo` SHALL be rejected with `400 VALIDATION_ERROR`. Requests without these
parameters SHALL behave exactly as before.

#### Scenario: Most popular manga of an era

- **WHEN** a client requests `GET /api/manga?sort=popularity&yearFrom=2013&yearTo=2019`
- **THEN** only works whose `year` is within `[2013, 2019]` are returned, most
  `members` first

#### Scenario: Inverted year range

- **WHEN** a client requests `GET /api/manga?yearFrom=2020&yearTo=2010`
- **THEN** the response is `400 VALIDATION_ERROR` and no query runs

### Requirement: Multilingual chapter sources

The scraper resolves chapters from many providers; the first provider that
serves a language wins per chapter, in this chain order: `mangadex` (en, es,
es-419, pt-BR, fr, it, id, ru, de, pl, tr, ar, vi, th, zh-Hans, zh-Hant, ko, ja,
uk, ro, hu, bg, el, hi, fa, ca, he, cs), `novelcool` (en, es, pt-BR, fr, it, de),
`mangakatana` (en), `mangapill` (en), `inmanga` (es), `mangaflix` (pt-BR),
`mangalivre` (pt-BR), `weebcentral` (en), `manhwaweb` (es). A provider that
fails is skipped and replaced by editing the scraper resolver.

#### Scenario: Language picker

- WHEN a work has chapters in several languages
- THEN the chapter list `<select>` lists only languages that have stored
  chapters, labelled by name with the chapter count, the remembered language
  (`manga-language` cookie, set on change) first and the rest by chapter count
- AND `languages[]` from `POST /v1/resolve-manga` is passed through additively
  and may be absent; the stored chapters stay the source of truth

#### Scenario: Preferred language without chapters

- WHEN the remembered or requested language has no chapters
- THEN the best available language is shown with the notice
  "No chapters in <language> yet. Showing <language>."

### Requirement: Chapters known before any source

The metadata catalog (`manga_chapter_info`) lists the chapters of a work before
any provider was asked. Such a chapter is addressed by number, `n<number>`
(`/manga/656/chapter/n5`), anywhere a stored chapter id is accepted.

#### Scenario: Manga page without stored chapters

- WHEN a work has catalog chapters and no stored source
- THEN the page lists the catalog chapters at once (number, title, date, volume
  cover) and the hero button reads "Start reading"
- AND the rows are replaced by the readable ones when a provider answers

#### Scenario: Opening a catalog chapter

- WHEN a reader opens a numbered chapter
- THEN the reader opens immediately and
  `GET /api/manga/:malId/chapters/n<number>/pages` searches the providers for up
  to 15 s (at most one search per manga every 30 s)
- AND when no source has it, the reader stays open and says "No sources found
  for this chapter.", with "Try again" and the neighbouring chapters

### Requirement: The catalog decides which chapters belong to a work

Providers are matched by title, so their chapters are checked against the
length of the work (MyAnimeList total or the last catalog chapter, whichever is
higher). Only finished works that are not webtoons are judged
(`@manga/utils/manga-work-length`). Nothing is deleted: the rows are left out
when read.

#### Scenario: A provider matched another work

- WHEN a provider lists several times the chapters of the work (a one-shot with
  the 700 chapters of its series)
- THEN none of its chapters are listed, and a language left without chapters is
  not offered

#### Scenario: A stray chapter

- WHEN up to 5 chapters come more than 10 numbers after the end of the work
- THEN they are not listed, and the chapter before them has no next one

#### Scenario: Chapter titles

- WHEN the language is English and the catalog has the title
- THEN the catalog title is shown; other languages keep their own title

### Requirement: Page image proxy hosts

Page images are fetched server-side through `GET /api/manga/image/:token`
(HMAC-signed, expiring). The host guard accepts only `https` URLs on public DNS
names (no IP literals, `localhost` or internal suffixes; every redirect hop is
re-validated). Known CDNs get a default `Referer`, overridden by the headers the
scraper returns with the pages: `*.mangakatana.com`, `cdn.readdetectiveconan.com`
(`https://mangapill.com/`), `cdn1.intomanga.com`, `static.mangaflix.net`,
`*.movietop.cc` (NovelCool), `uploads.mangadex.org`, `*.mangadex.network`.
Look-alike hosts (`movietop.cc.evil.com`) never inherit a profile.

#### Scenario: Expiring image URLs

- WHEN an image comes from a MangaDex@Home node (`*.mangadex.network`)
- THEN it is cached for 10 minutes, while other hosts keep the 30 minute TTL

### Requirement: Media gallery

`/manga/:malId/:slug/media` shows every image of a work in the same "Media
gallery" as the anime page: banners, volume covers (`manga_volume_info`,
labelled `Vol. N`) and the other covers of `manga_media`. An image stored twice
is shown once. The tab exists only when there is an image to show, and adult
works have no page at all.
