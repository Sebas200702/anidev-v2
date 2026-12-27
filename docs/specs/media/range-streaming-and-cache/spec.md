## Purpose

Provides zero-buffer HTTP `Range` (`206 Partial Content`) streaming for episode and music media, version/resolution-aware cache keys, SSRF and timeout guards on upstream fetches, and bounded disk caching for optimized images.

## ADDED Requirements

### Requirement: Raw media keys include version and resolution

The media cache MUST include both `version` and `resolution` segments when building raw media and raw metadata cache keys so distinct variants of the same music track or episode never collide.

#### Scenario: Different resolutions of the same music track

- **WHEN** a client requests `/media/music/42/video?version=1&resolution=720p` followed by `/media/music/42/video?version=1&resolution=1080p`
- **THEN** the cache stores and resolves two distinct metadata keys and serves the matching upstream URL for each request

### Requirement: Raw media metadata is serialized once

The media cache store MUST pass `RawMeta` objects directly to `cacheSet` and `cacheGet` without applying redundant `JSON.stringify` or `JSON.parse` calls.

#### Scenario: Metadata round-trip

- **WHEN** `writeRawMeta` stores `{ src: 'https://cdn.example.com/op1.webm' }` and `readRawMeta` reads it back
- **THEN** `readRawMeta` returns the typed `RawMeta` object after a single JSON parse inside `cacheGet`

### Requirement: Episode and music media support HTTP Range streaming without full-file RAM buffering

The `/media/[...path]` endpoint MUST stream episode and music assets using a `ReadableStream` without buffering the full file in memory, forwarding `Range` headers and returning `206 Partial Content` with `Accept-Ranges: bytes` and `Content-Range` when a byte range is requested.

#### Scenario: Client seeks within a video or audio stream

- **WHEN** a client sends `GET /media/music/1/video` with header `Range: bytes=0-1023`
- **THEN** the server forwards the `Range` header to the upstream asset, responds with status `206 Partial Content`, includes `Content-Range` and `Accept-Ranges: bytes`, and streams only the requested byte slice

#### Scenario: Full stream request without Range header

- **WHEN** a client sends `GET /media/music/1/audio` without a `Range` header
- **THEN** the server responds with `200 OK`, `Accept-Ranges: bytes`, and streams the upstream response body without writing the full file to unbounded temporary disk files

#### Scenario: Video request without Range header

- **WHEN** a client sends `GET /media/music/1/video` without a `Range` header
- **THEN** the server fetches the upstream asset with `Range: bytes=0-` (hosts that require a range answer) and responds with `206 Partial Content` and `Content-Range` for the first chunk; a client-provided `Range` is forwarded unchanged and audio/image requests are not altered

### Requirement: Music files are kept by the CDN only

The server MUST NOT store music audio or video, and browsers MUST be told not to (`Cache-Control: private, no-store`). A first play MUST be streamed with its ranges while the CDN is asked for the whole file (`/file`), and a play MUST be sent to that copy only after the CDN answered a range from it. The whole file MUST carry its `Content-Length`, without which the CDN cannot cut ranges.

#### Scenario: A song played before

- **WHEN** a listener starts a file the CDN holds
- **THEN** the server answers `302` to its `/file` path and does not ask the upstream host

#### Scenario: The CDN does not keep the file

- **WHEN** the CDN fetched the file but does not answer from its own copy
- **THEN** plays keep streaming from the first path

### Requirement: Outbound media fetches enforce timeouts and SSRF protection

The media fetch service MUST reject non-HTTPS URLs, URLs with embedded credentials, and loopback, private, or link-local IP addresses, and MUST apply a default timeout via `AbortSignal.timeout` when no signal is provided.

#### Scenario: Private or loopback upstream URL is rejected

- **WHEN** a media asset resolves to `http://127.0.0.1/secret` or `https://169.254.169.254/latest/meta-data`
- **THEN** the media fetch service throws a typed error before opening a network connection

#### Scenario: Hung upstream CDN times out

- **WHEN** an upstream CDN does not respond within the configured fetch timeout
- **THEN** the request aborts cleanly and maps to `503 EXTERNAL_API_ERROR` with a `Retry-After` header

### Requirement: Optimized images use bounded disk cache and revalidated HTTP headers

Optimized image buffers produced by Sharp MUST be cached on local disk with a bounded size limit rather than as base64 strings inside Dragonfly, and `/media/*` image responses for URLs without a matching picture tag MUST include `Cache-Control: public, max-age=3600, s-maxage=21600, stale-while-revalidate=604800` and a strong `ETag` derived from the stored `src` and the transform options. A matching `If-None-Match` MUST be answered `304` before any fetch, transform or miss-budget charge. The disk key MUST include a signature of the stored `src` values. A URL whose `v` tag matches a stored picture MUST serve that picture with `Cache-Control: public, max-age=31536000, immutable`; a `v` no stored picture has MUST be redirected to the URL without it, creating no disk entry. A URL whose `e` equals the entity's current picture revision MUST be served `immutable` for a year unless the answer is a stand-in; any other `e` MUST keep the short lifetime. Replacing or removing a stored picture of an entity MUST change the revision pages emit for it.

#### Scenario: Optimized image response headers and storage

- **WHEN** a client requests `GET /media/anime/5114/poster/large?w=400&q=85`
- **THEN** the response includes that `Cache-Control` and an `ETag`, and no base64 image buffer is written to Dragonfly
