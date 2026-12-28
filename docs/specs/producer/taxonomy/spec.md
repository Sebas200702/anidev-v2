# producer/taxonomy Specification

## Purpose

Expose studios, producers, licensors (the `producer` entity) and magazines and
the works credited to them, so clients can browse the catalog by company.

## Magazine data

A magazine shares its MAL number with a `producer` row but SHALL show its own
`magazine` data (name, publisher, demographic, founding date, website, facts,
links). It SHALL never show a company's logo, founding date, about or website.
Without a `magazine` row the name comes from the producer titles.

## Requirements

### Requirement: Producer list

The system SHALL serve `GET /api/producers` with `page`/`limit` pagination,
an optional `query` matched against every producer title, an optional `role`
(`studio | producer | licensor | serialization`) that keeps only producers
credited in that role, and `sort` by `works` (default, descending) or `name`.

#### Scenario: Studios ordered by work count

- **WHEN** a client requests `/api/producers?role=studio`
- **THEN** the response lists producers with at least one `studio` credit,
  most credited first, with `meta.total` and `meta.hasNext`

#### Scenario: Search by alternative title

- **WHEN** a client requests `/api/producers?query=<alternative title>`
- **THEN** the producer whose non-default title matches is returned

### Requirement: Producer detail

The system SHALL serve `GET /api/producers/:malId` with the default name,
alternative titles, established date, about text and the number of credited
works per role. The response SHALL be `404 PRODUCER_NOT_FOUND`
when the id does not exist.

#### Scenario: Studio detail

- **WHEN** a client requests an existing studio
- **THEN** the response includes `counts.studio` equal to the number of anime
  that credit it as studio

#### Scenario: Unknown producer

- **WHEN** a client requests a MAL id with no producer row
- **THEN** the API responds `404` with code `PRODUCER_NOT_FOUND`

### Requirement: Works by producer

The system SHALL serve `GET /api/producers/:malId/anime` (optional `role`) and
`GET /api/producers/:malId/manga` as paginated card lists. Both lists SHALL
apply the same fail-closed `safe` parental floor as the catalog lists.

#### Scenario: Anime produced as studio

- **WHEN** a client requests `/api/producers/<id>/anime?role=studio`
- **THEN** only anime crediting the producer as `studio` are returned

#### Scenario: Unknown producer works

- **WHEN** the producer does not exist
- **THEN** both endpoints respond `404 PRODUCER_NOT_FOUND`

### Requirement: Anime list filter by producer

`GET /api/anime` SHALL accept `producer` (comma-separated MAL ids) and
`producerRole`, returning only anime credited to any of those producers, in
that role when one is given. The filters SHALL be part of the list cache key.

#### Scenario: Filter by studio

- **WHEN** a client requests `/api/anime?producer=<id>&producerRole=studio`
- **THEN** every returned anime credits `<id>` as studio

#### Scenario: Invalid producer id

- **WHEN** `producer` contains a non-numeric value
- **THEN** the API responds `400 VALIDATION_ERROR`

### Requirement: Studio country and links

The studio page SHALL show the producer's country, official website and stored
links only when present, rendering only absolute `http(s)` URLs.

### Requirement: Studio media

The studio page SHALL list every stored logo of the studio on
`/studio/:malId/:slug/media`, with the anime and manga gallery and image viewer
(no filter chips or tile tags; each image is named a logo), served through
`/media` and ordered by `priority`. A logo SHALL be shown whole, never cropped,
on a mid-gray plate in the grid and in the viewer, so black and white artwork
both read. Provider placeholders SHALL be left out and an identical URL SHALL
appear once. The `Media` tab SHALL exist only when at least one image remains;
otherwise the URL behaves like any tab without data (302 to Overview). Overview
SHALL preview the gallery with a "View all" link only from two images up. Title,
card and canonical follow the other entity tabs.

A stored studio logo SHALL sit on the same plate in the studio page header, the
studio search rows and top result, the home dossier and the studio's Open Graph
card, so a dark logo stays readable. The small studio chips of `/anime` keep the dark tile, and posters,
portraits and magazine pages are unchanged.

#### Scenario: One logo

- **WHEN** the studio has a single stored logo
- **THEN** the page offers the `Media` tab and Overview shows no preview

#### Scenario: No logo

- **WHEN** the studio has no stored logo and `/studio/:malId/:slug/media` is requested
- **THEN** the response redirects (302) to Overview

### Requirement: Magazine media

A magazine MAY have logos of its own (`magazine_media`, with `license`,
`license_url`, `author` and `file_page_url`), served through
`/media/magazine/:id/logo` only. A company logo SHALL never stand in for them.
With a stored logo, the magazine page header, search rows, quick search, top
result, home dossier and Open Graph card draw it on the logo plate, in place of
any bundled logo; without one, each stays as it is (bundled logo or wordmark).
The `Media` tab on `/magazine/:malId/:slug/media` follows the studio rules: it
exists from one logo, Overview previews it from two, logos are shown whole on
the plate. When a stored licence is not public domain, the gallery and its
Overview preview SHALL show the author and licence under the grid, linking the
licence and the file page, naming the image when there are several.

#### Scenario: Credited logo

- **WHEN** a magazine logo is stored with licence `CC BY-SA 3.0`
- **THEN** its author, licence and file page link are shown under the gallery

#### Scenario: No stored logo

- **WHEN** a magazine has no `magazine_media` row
- **THEN** there is no `Media` tab and the page looks as before

### Requirement: Studio hero without art

A studio page with no stored logo and no popular work SHALL draw a plate with the
studio's name and request no logo.

#### Scenario: Nothing to draw

- **WHEN** the studio has neither a stored logo nor a popular anime
- **THEN** the hero and the Open Graph card make no logo request
