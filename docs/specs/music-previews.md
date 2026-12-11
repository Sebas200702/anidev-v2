# Music previews

`GET /api/music/:id/preview` (public) returns `{ data: { previews }, status, meta }`.

- Try-before-play only (S3): never mixed into `/sources`, never enqueued as a track's source.
- Resolved on demand: `POST /v1/resolve-preview` on `PROVIDER_SERVICE_URL`, through
  `musicProviderClient.post(path, musicId)`. Each preview: `provider`, `previewUrl`,
  `trackName`, `artistName`, `artworkUrl?`, `durationMs?`, `matchScore`.
- Cached in Redis (`music-preview:<id>`, 1800 s); never persisted (Deezer URLs expire).
  An empty result is cached too.
- Missing track or scraper 404 -> `404 MUSIC_NOT_FOUND`; invalid id -> `400`.
- Scraper failure -> `200` with `previews: []`, cached for 300 s only.
  Missing `PROVIDER_SERVICE_URL` answers empty without caching.
