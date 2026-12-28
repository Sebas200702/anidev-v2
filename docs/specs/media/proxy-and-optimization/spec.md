## Purpose

Keeps the image/media proxy trustworthy under adversarial input: unsupported paths fail as client errors, optimization parameters are bounded, upstream payloads are size-capped and MIME-restricted, and the default Astro image endpoint never transforms remote sources.

## ADDED Requirements

### Requirement: Unsupported media entities fail as client errors

Media path segments that parse but resolve to no supported entity (e.g. `studio`) MUST fail with a 4xx domain error (`MEDIA_NOT_FOUND` / `INVALID_IMAGE_PATH`), never as a `503` infrastructure error, and MUST NOT trigger monitoring error alerts.

#### Scenario: Studio path is a client error

- **WHEN** a client requests `GET /media/studio/1/poster`
- **THEN** the response is `404` (or `400`) with the corresponding stable code, and no `InfraError` alert is emitted

### Requirement: Optimization parameters are bounded

The media request schema MUST bound the `w` parameter to an allowlisted range (e.g. `16`–`2048`) and normalize equivalent values, so the sharp transform and cache-key space cannot be expanded arbitrarily by a client.

#### Scenario: Out-of-range width is rejected

- **WHEN** a client requests `/media/anime/5114/poster?w=999999`
- **THEN** the request fails validation with `400` before any upstream fetch or sharp transform

### Requirement: Raw media responses are MIME-restricted and nosniff-protected

Raw (non-optimized) media responses MUST allowlist upstream content types (`video/*`, `audio/*`, and image types for image entities), apply `X-Content-Type-Options: nosniff`, and MUST NOT forward arbitrary upstream `text/html` content under the app origin.

#### Scenario: Upstream returns text/html for an episode source

- **WHEN** the upstream source for a raw episode asset responds with `Content-Type: text/html`
- **THEN** the proxy rejects or sanitizes the response and never serves executable HTML from the `/media` origin

### Requirement: Raw media fetches enforce a byte budget

Raw media streaming MUST abort with a typed error when the upstream exceeds the configured byte budget or does not respond within the timeout, and MUST NOT buffer the full asset in process memory or unbounded temporary files.

#### Scenario: Huge upstream body is cut off

- **WHEN** an upstream source streams a body larger than the configured budget
- **THEN** the request aborts cleanly with `503 EXTERNAL_API_ERROR` and no partial body is cached as complete

### Requirement: Remote image transformation stays disabled

The Astro image endpoint (`/_image`) MUST NOT transform remote sources unless an explicit allowlist (`image.remotePatterns`) is configured and security-reviewed; the local branch MUST remain limited to files inside the build output directory.

#### Scenario: Remote transform without allowlist is refused

- **WHEN** a client requests `/_image?href=https://evil.example/avif` with no remote allowlist configured
- **THEN** the endpoint refuses the request with `403` and no remote fetch occurs

### Requirement: Only expensive media work spends the strict rate-limit budget

The middleware MUST apply only a loose per-IP ceiling (`rl:media-hit:<ip>`, 3000/min) to every `/media` request. The strict per-IP budget (`rl:media:<ip>`, 300/min) MUST be charged only for cache misses before any origin fetch or optimization, for every streamed (audio/video) request before the upstream stream opens, and for every rejected (`400`) request. Either bucket answers `429 RATE_LIMITED` with `Retry-After` when exhausted; a cache backend failure fails open, as every other bucket does.

#### Scenario: Cached images keep loading on a dense page

- **WHEN** a visitor requests 400 already-cached `/media` images within one minute
- **THEN** every response is `200` and the strict `rl:media:<ip>` budget is not spent

#### Scenario: Over-budget miss never reaches the origin

- **WHEN** a request misses the media cache after its IP exhausted the strict budget
- **THEN** the route answers `429` with `Retry-After` and no upstream fetch or `sharp` work runs

### Requirement: A slot without artwork borrows another before the placeholder

When a slot has no artwork, or all of it is gone upstream, `/media` MUST try the stand-ins of `MEDIA_FALLBACKS` in order: episode thumbnail → anime background, banner, poster; anime banner → background, poster; anime background → banner, poster; anime poster → banner, background; manga banner → cover; manga cover → banner. Logos and clear art have none. A stand-in MUST be cached for one hour only (disk and `Cache-Control: public, max-age=3600`), so the real image shows once it exists. An upstream outage of the slot's own artwork is still an error, as before.

### Requirement: Missing images resolve to entity-specific placeholders

When no real asset matches a `/media` request, the proxy MUST serve the
placeholder of that entity and media type from the static family in
`/placeholders/*.svg` (`anime-poster`, `anime-banner` — also for `background`
and `clearart` —, `anime-logo` for `clearlogo`, `episode-thumbnail`,
`character-portrait`, `staff-photo`, `manga-cover`, `music-cover`,
`studio-logo`), rasterized by the normal optimization pipeline. A requested
width (`w`) under 160px MUST use the small tier (`{kind}-small.svg`); an entity
without a placeholder kind falls back to the generic placeholder image.
Placeholder files MUST be read from local disk (`public`, then `dist/client`),
only for strict `/placeholders/{name}.svg` paths, never self-fetched over the
network. A response built from any placeholder MUST NOT be cached, so a real
image added later is served on the next request.

On the client, `Picture` MUST show the same placeholder plate (derived from the
`/media` URL, small tier for slots under 80px) while the image loads and keep it
when the image fails, and card fallbacks MUST use the shared `MediaPlaceholder`
instead of ad-hoc icons.

#### Scenario: Character without a portrait

- **WHEN** a client requests `/media/character/9/image?w=96` and the character
  has no image
- **THEN** the response is the rasterized `character-portrait-small.svg` and
  nothing is written to the media cache

### Requirement: Provider "no image" art is never served as real art

Stored URLs that are a provider's own "no image" art MUST be skipped when
resolving an asset, so the entity placeholder is used instead. The rule matches
the file name on the provider's hosts (host or subdomain): MyAnimeList
`questionmark_23.gif`, `qm_50.gif`, `na.gif`, `na_series.gif` and
`apple-touch-icon-256.png`, and AniList `default.jpg`.

#### Scenario: Staff stored with MAL's question mark

- **WHEN** a person's only stored photo is
  `https://cdn.myanimelist.net/images/questionmark_23.gif`
- **THEN** `/media` serves the `staff-photo` placeholder, not the question mark

### Requirement: The preferred title logo stays readable on dark surfaces

For the preferred clear logo of an entity (`clearlogo`, index 1), the proxy MUST
fetch up to four candidate variants at once and measure each one's lightness
(mean Rec. 709 luminance of its visible pixels, on a 64px-wide sample). It MUST
keep the first live candidate unless its lightness is under `0.35` and another
variant is at least `0.15` lighter, in which case the lightest one is served.
When none of those candidates is live it MUST fall back to the remaining ones in
order, and an upstream outage (anything but `403`/`404`/`410`) MUST propagate as
it does for other assets. Optimized clear-logo cache keys MUST carry the tag
`readable1` (`READABLE_LOGO` in `src/domains/media/constants.ts`), so logos
cached before this selection are recomputed. Where a logo is drawn on a dark
surface, the `.logo-outline` style MAY add a thin light contour to the image.

#### Scenario: Dark preferred logo with a light variant

- **WHEN** an anime's first clear logo is black (lightness under `0.35`) and one
  of its next three variants is white
- **THEN** `/media/anime/{malId}/clearlogo` serves the white variant

#### Scenario: Readable preferred logo

- **WHEN** the first clear logo's lightness is `0.35` or more
- **THEN** it is served unchanged, whatever the other variants measure

### Requirement: Originals are asked for politely

A picture host that answers `429` or `503` MUST NOT be retried within that
request. The response is `503` with a short `Retry-After`, and nothing is
cached, so the picture is never remembered as missing. Requests wanting the same
original at once MUST share one download, and at most two requests at a time
may wait on a Wikimedia host. Wikimedia and MangaDex are sent
`AniDevMediaProxy/1.0 (+https://anidev.app)` and no other contact.

#### Scenario: Wikimedia refuses an original

- **GIVEN** a stored Wikimedia Commons picture
- **WHEN** the host answers `429`
- **THEN** the response is `503` with `Retry-After`
- **AND** the next request asks the host again
