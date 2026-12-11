# Music sources

`GET /api/music/:id/sources` (public) returns `{ data: { sources }, status, meta }`.

- Stored first: `music_resolution` rows with an audio or video URL, provider `stored`.
- Otherwise resolved on demand: `POST /v1/resolve-music` on `PROVIDER_SERVICE_URL`
  (Bearer `PROVIDER_SERVICE_SECRET`), through `musicProviderClient.post(path, musicId)`,
  which is generic over the endpoint path (lyrics and previews reuse it).
- Scraper 404 -> `404 MUSIC_NOT_FOUND`; empty list (or only unplayable sources) -> `200` with `sources: []` and the same marker.
- Scraper failure (network, non-2xx, timeout) -> `200` with `sources: []` and the
  Redis marker `music-src-fail:<id>` for 300 s, during which the scraper is not called.
  Missing `PROVIDER_SERVICE_URL` answers empty without a marker.
- Only full tracks; YouTube/Spotify providers and hosts are never returned (S2).
  Spotify/Apple/Amazon store links stay external links (`streams` on music detail).
