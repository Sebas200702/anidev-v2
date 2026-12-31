# seo/sitemap Specification

## Purpose

Tell crawlers which public pages exist and which paths to skip, using only
pages that actually render and only content that passes the default parental
floor.

## Requirements

### Requirement: Sitemap index

The system SHALL serve `GET /sitemap.xml` as a sitemaps.org sitemap index that
lists one `<sitemap>` entry per page of every registered segment, with
absolute URLs built from `APP_BASE_URL`.

#### Scenario: Index lists every segment page

- **WHEN** a crawler requests `/sitemap.xml`
- **THEN** the response is `200` with `Content-Type: application/xml`
- **AND** it lists `/sitemaps/static-1.xml`, `/sitemaps/genres-1.xml` and one
  `/sitemaps/anime-<n>.xml` entry per page of the anime segment

### Requirement: Only pages worth indexing are submitted

The system SHALL list, on top of the parental floor:

| Segment                    | Listed when                                                                |
| -------------------------- | -------------------------------------------------------------------------- |
| `anime`                    | `members >= 1000`                                                          |
| `manga`                    | `members >= 1000`                                                          |
| `character`                | `favorites >= 50` and the name is not provisional                          |
| `music`                    | the song is safe and `popularity >= 50000`                                 |
| `artist`                   | at least 2 distinct safe songs, one with `popularity >= 50000`; not merged |
| `studio`                   | at least 3 distinct safe anime credited as studio                          |
| `magazine`                 | at least 5 distinct safe manga serialized in it                            |
| `static`, `genres`, `news` | no floor                                                                   |

A song's `popularity` is the member count of the most popular anime linked to
it.

There SHALL be no staff segment: `staff.favorites` is null on every row, so
nothing tells which staff pages are worth indexing. Pages left out stay public,
crawlable and indexable (no `noindex`). Entries carry no `<lastmod>`, because no
core table has an update timestamp.

#### Scenario: Unpopular entity

- **WHEN** an anime has fewer than 1000 members
- **THEN** it does not appear in any sitemap page
- **AND** its detail page is still served and indexable

#### Scenario: Unpopular song

- **WHEN** a safe song has a `popularity` below 50000, or none
- **THEN** it does not appear in any sitemap page
- **AND** its page is still served and indexable

#### Scenario: Staff segment

- **WHEN** a crawler requests `/sitemaps/staff-1.xml`
- **THEN** the response is `404`

### Requirement: Paged URL sets

The system SHALL serve `GET /sitemaps/<segment>-<n>.xml` as a sitemaps.org
URL set with at most 10,000 URLs per page, and SHALL answer `404` for an
unknown segment or a page number outside the segment's range.

#### Scenario: Anime segment page

- **WHEN** a crawler requests `/sitemaps/anime-1.xml`
- **THEN** each `<url>` points to an existing anime detail page
  (`/anime/<malId>/<slug>`), ordered by MAL id

#### Scenario: Adult works are excluded

- **WHEN** an anime fails the `safe` parental floor
- **THEN** it does not appear in any sitemap page

#### Scenario: Unknown segment or page

- **WHEN** a crawler requests `/sitemaps/unknown-1.xml` or `/sitemaps/anime-999.xml`
- **THEN** the response is `404`

### Requirement: Crawler directives

The system SHALL serve `GET /robots.txt` as `text/plain`. The file SHALL
allow crawling, disallow `/api/` and `/showcase`, and reference the absolute
sitemap index URL.

#### Scenario: robots.txt content

- **WHEN** a crawler requests `/robots.txt`
- **THEN** the body contains `Disallow: /api/`, `Disallow: /showcase` and
  `Sitemap: <APP_BASE_URL>/sitemap.xml`

### Requirement: Public and cacheable

Sitemaps and `robots.txt` SHALL be reachable without a session. They SHALL be
served from cache, and SHALL degrade to `503` with `Retry-After` when the
database is unavailable and no cached copy exists.

#### Scenario: Anonymous crawler

- **WHEN** a request without session cookies hits `/sitemap.xml`
- **THEN** it is not redirected to login

### Requirement: News segment

The system SHALL list published news articles (`/news/:id/:slug`) in the
`news` segment, with the `/news` landing once there is at least one. Drafts and
discarded articles SHALL NOT be listed.
