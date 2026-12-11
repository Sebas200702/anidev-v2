# Music lyrics

`GET /api/music/:id/lyrics[?cut=<cut_key>]` (public) returns
`{ data: { lyrics, cutStatus? }, status, meta }`.

- `lyrics` is `null` or `{ source, synced, aligned, confidence?, lines, plain? }`;
  a line is `{ timeMs?, text, romaji?, es?, en?, translation? }`.
- Raw lyrics: stored in `music_lyrics` first, else resolved once through
  `POST /v1/resolve-lyrics` (`musicProviderClient`) and persisted. LRC is parsed
  to `{ timeMs, text }[]` (`[mm:ss.xx]`/`[mm:ss.xxx]`, several timestamps per
  line, metadata tags ignored); the NetEase translation LRC is merged by `timeMs`
  as `translation`. Untimed or plain-only lyrics -> `synced: false`, one line per
  text line.
- Scraper `null` or failure -> `lyrics: null` and the Redis marker
  `music-lyrics-fail:<id>` for 300 s, during which the scraper is not called.
  Scraper 404 -> `404 MUSIC_NOT_FOUND`.
- `cut` must match `version:<int>` or `episode:<int>:<int>:<int>`, else `400`.
  With a cut: `music_lyric_cut.status = 'aligned'` -> its lines (`aligned: true`,
  `confidence`); otherwise the raw lines (`aligned: false`) and a `pending`
  `music_lyric_cut` row is inserted (`ON CONFLICT DO NOTHING`) for the alignment
  worker. `cutStatus` reports the cut row status.
- Romaji/ES/EN come from the worker (stored in `lines`); the app adds no
  transliteration dependency.
