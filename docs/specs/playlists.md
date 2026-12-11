# Playlists

User playlists, published (shareable) playlists, system playlists and likes.
Schema: `src/lib/db/schemas/playlist.ts` (migration `drizzle/0024_*.sql`).
Owner routes live under `/api/user/playlists*`; public read, search and like
routes live under `/api/playlists*` (see "Public endpoints").

## Model

- `playlist`: `id`, `user_id` (nullable), `owner_kind` (`user` | `system`),
  `generator_key` (unique, nullable), `name` (1-100), `description` (max 500,
  nullable), `visibility` (`private` | `unlisted` | `published`, default `private`),
  `published_at`, `like_count` (denormalized), `source_playlist_id`
  (`ON DELETE SET NULL`), timestamps.
- `playlist_track`: `(playlist_id, music_id)` primary key, explicit `position`
  (gaps allowed after removals; reorder rewrites `0..n-1`).
- `playlist_like`: `(playlist_id, user_id)` primary key, cascade on both FKs.
- Indexes: `(visibility, like_count DESC)`, trigram GIN on the lower-cased,
  space-free `name` (published search), `(playlist_id, position)`, `user_id`.

## Rules

- The 200-playlists cap is atomic: `createWithinCap` and `duplicate` take a per-user advisory lock (`pg_advisory_xact_lock`) before counting, so concurrent creates cannot exceed it.
- Reorder is validated under the playlist row lock inside the same transaction (`reorder` answers `ok` or `invalid`), so a concurrent add/remove cannot make a permutation stale.
- Caps: 200 playlists per user, 1000 tracks per playlist (user and system) ->
  `409 PLAYLIST_LIMIT_EXCEEDED`. A track appears once per playlist ->
  `409 PLAYLIST_TRACK_DUPLICATE`.
- Owner-only: every owner route resolves the playlist with `user_id = caller`;
  someone else's playlist, or a system playlist, answers `404
  PLAYLIST_NOT_FOUND` (existence is never leaked).
- Visibility: `private` = owner only; `unlisted` = readable, likeable and
  duplicable by anyone holding the id (`findSharedById`) but excluded from
  `findPublished`/search; `published` = the same plus searchable
  (`findPublished`, `findPublishedById`). Publishing sets `published_at` only the first time; unpublishing
  returns the playlist to `private`, keeps `published_at` and leaves likes
  intact.
- Likes (repository): `like`/`unlike` insert/delete the row and adjust
  `like_count` in the same transaction under a row lock; both idempotent;
  `like` only for published or unlisted playlists (otherwise `unavailable`);
  `unlike` works at any visibility (a user can always remove their own like), except that on a private playlist a caller who is neither the owner nor a previous liker gets `unavailable` (404), so existence and counts never leak. `removeTrack` runs under the playlist row lock in one transaction (no position compaction).
- System playlists: `owner_kind = 'system'` <=> `user_id IS NULL` <=
  `generator_key IS NOT NULL` (DB CHECKs); always `published`. They are created
  and refreshed only by `upsertSystemPlaylist({generatorKey, name,
  description, musicIds})`, which upserts by `generator_key` and replaces the
  tracks (positions `0..n-1`, duplicates dropped, capped at 1000) in one
  transaction; the same input twice yields the same state. `findPublished`
  includes them; `ownerKind` optionally filters.
- Generator (`src/domains/user/services/system-playlists/`, runner
  `bun scripts/generate-system-playlists.ts`, no package.json script; idempotent,
  schedule it with cron/Dokploy; targets `DATABASE_URL`). One unit per kind, each
  upserting through `upsertSystemPlaylist` with a stable key: `season:<year>-<season>`
  (4 latest seasons with playable tracks), `genre:<slug>` (12 genres with most
  tracks), `artist:<id>` (20 artists with >= 8 tracks), `popular:global`. Tracks
  come from `systemPlaylistTracksRepository` (`@music/repositories/system-playlist-tracks`):
  only playable (has a `music_resolution` row) and non-adult tracks, at most 50 per
  playlist, ordered by best anime score (popular: play counts, see below) then `music.id`,
  so reruns do not churn. A playlist with fewer than 5 tracks is skipped, not written;
  keys that stop being generated are left as they are. "Para ti" is not a stored
  system playlist (see "For you" below).
- Popular: `findPopularTracks` ranks playable, non-adult tracks by number of plays
  (`music_play`, see `music-plays.md`) over the last 30 days (`POPULAR_PLAYS_WINDOW_DAYS`),
  ties by lower `music.id`. If fewer than 20 distinct tracks were played in that window
  (`POPULAR_MIN_PLAYED_TRACKS`, or the requested limit when smaller) the signal is too
  thin and it falls back to the MAL `members` ranking of the anime the track belongs to.
  If the play ranking has fewer tracks than the limit (but passes the threshold), the
  remainder is topped up from that members ranking, skipping tracks already included,
  play-ranked tracks first.
  The generator is unchanged.
- Duplicate: allowed when the source is published or unlisted (user or system) or owned by
  the caller; otherwise 404. Creates a private playlist owned by the caller
  (name defaults to the source name cut to 100 chars; description copied),
  copies tracks in order and sets `source_playlist_id`, in one transaction.
  Likes are not copied; the copy is independent afterwards.

## Owner endpoints

All require a session (`401` otherwise), answer `Cache-Control: private,
no-store` and the `{data, status, meta}` envelope. A playlist payload is
`{id, name, description, visibility, ownerKind, sourcePlaylistId, likeCount,
publishedAt, trackCount, createdAt, updatedAt}`.

| Method and path                                  | Body                                                | Success                                         | Errors                                   |
| ------------------------------------------------ | --------------------------------------------------- | ----------------------------------------------- | ---------------------------------------- |
| `GET /api/user/playlists`                        | -                                                   | 200 own playlists + `meta.count`                | 401                                      |
| `POST /api/user/playlists`                       | `{name}`                                            | 201 playlist                                    | 400, 401, 409 cap                        |
| `GET /api/user/playlists/:id`                    | -                                                   | 200 playlist + `tracks` (music cards, in order) | 400, 401, 404                            |
| `PATCH /api/user/playlists/:id`                  | `{name?, visibility?, description?}` (at least one) | 200 playlist                                    | 400, 401, 404                            |
| `DELETE /api/user/playlists/:id`                 | -                                                   | 204                                             | 401, 404                                 |
| `POST /api/user/playlists/:id/duplicate`         | optional `{name}`                                   | 201 new private playlist                        | 400, 401, 404 source, 409 cap            |
| `POST /api/user/playlists/:id/tracks`            | `{musicId}`                                         | 201 `{playlistId, musicId, position}`           | 400, 401, 404 (playlist or music), 409   |
| `PUT /api/user/playlists/:id/tracks`             | `{musicIds}` (permutation of current tracks)        | 200 `{playlistId, musicIds}`                    | 400 `PLAYLIST_REORDER_INVALID`, 401, 404 |
| `DELETE /api/user/playlists/:id/tracks/:musicId` | -                                                   | 204                                             | 401, 404 (playlist or track)             |

Request bodies are `.strict()`; unknown keys are a 400. CSRF/origin checks are
Astro's `checkOrigin`, unchanged.

## Public endpoints

`/api/playlists` is a public prefix (`src/config/public-routes.ts`), so reads
need no session; the like handlers enforce one with `requireAuthSession`.
Search lists only `published` playlists; `unlisted` ones are reachable only by
id and `private` ones only by their owner. A playlist payload is the one above.

| Method and path                  | Notes                                                                                                     | Success                                                                                    | Errors                                       |
| -------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------- |
| `GET /api/playlists?q=&page=`    | `q` optional name fragment (max 100), `page` 1-1000 (default 1); 20 per page, most liked then most recent | 200 playlists + `meta {count, page, pageSize}`, `Cache-Control: public, max-age=30`        | 400                                          |
| `GET /api/playlists/:id`         | published/unlisted: anyone; private: owner only (session optional)                                        | 200 playlist + ordered `tracks`; `public, max-age=30`, or `private, no-store` when private | 400, 404 (private of someone else / missing) |
| `PUT /api/playlists/:id/like`    | session required; idempotent; published or unlisted only                                                  | 200 `{playlistId, liked: true, likeCount}`, `private, no-store`                            | 400, 401, 404 (private / missing)            |
| `DELETE /api/playlists/:id/like` | session required; idempotent; allowed at any visibility; private: owner or previous liker only            | 200 `{playlistId, liked: false, likeCount}`                                                | 400, 401, 404 (missing / private stranger)   |

Error responses of the owner `DELETE` routes (204 wrapper) are `private,
no-store` too, including the unauthenticated 401. The duplicate body is
optional: empty, `{}` and JSON `null` all mean "default name"; anything else
that is not `{name}` (arrays, strings, blank or null name, unknown keys,
malformed JSON) is a 400.

Global search: `GET /api/search/all` appends a trailing section
`{ type: 'playlists', list: Playlist[], total, error }` after the eight
catalog groups. It reads published playlists only (never unlisted/private),
fetches the 30 most liked matching the name fragment, re-ranks them by name
match (exact, prefix, word, contains; ties keep likes order) and cuts to
`limit`. `total` is the matches within that 30-row window. Not cached, so an
unpublished playlist disappears at once; a failure yields
`{ list: [], total: 0, error: true }` without failing the response. The
catalog groups are unchanged, and the SSR search page does not receive the
section (the service's `search` still returns catalogs only).

## For you

Per-user, private mixes computed on request and never stored as playlists (system
playlists have no user). All routes need a session (`401` otherwise) and answer
`Cache-Control: private, no-store`.

- `GET /api/user/playlists/for-you` -> `{ data: { mixes }, meta: { count } }`. Each
  mix: `{ key, kind, seed?, trackCount, previewTracks }`; `previewTracks` are the
  first 4 tracks as music cards (same shape as playlist detail tracks).
- `GET /api/user/playlists/for-you/:mixKey` -> `{ data: { mix, tracks } }` with
  `mix = { key, kind, seed?, trackCount }` and all tracks (up to 30) as music
  cards. `404 PLAYLIST_NOT_FOUND` when the key is not in the caller's current set.
- `POST /api/user/playlists/for-you/:mixKey/save` (optional body `{ name }`, same
  validation as playlist create) -> `201` with the playlist summary: a snapshot of
  the mix's current tracks, in order, as a new **private** playlist the caller owns
  and can edit (`sourcePlaylistId` stays `null`). Created in one repository
  transaction under the per-user lock (cap check, playlist and all tracks; never
  visible half-built). Ids deleted or no longer playable/public since the mix was
  cached are skipped. `404` unknown key or no saveable track left, `409
  PLAYLIST_LIMIT_EXCEEDED` at the per-user cap. Saving twice makes two playlists.
  The default name is an English plain string: `On Repeat`, `Discovery`,
  `Rediscover`, `Popular`, or `Mix: <seed name>`.

`seed` is `{ type: 'artist' | 'genre' | 'anime', id, name }`; the UI localizes the
title from `kind` + `seed`. Only playable, non-adult tracks are ever listed.

| `kind`            | `key`                                    | Tracks                                                                         |
| ----------------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| `taste` (1-6)     | `taste:artist:<id>` / `taste:genre:<id>` | The seed's tracks, the user's own played ones first.                           |
| `on-repeat`       | `on-repeat`                              | Played at least 2 times in the last 28 days, most played first.                |
| `discovery`       | `discovery`                              | Never-played tracks of the user's top artists/anime/genres, ranked by match.   |
| `rediscover`      | `rediscover`                             | Played at least 3 times in total, none in the last 30 days, most played first. |
| `anime` (up to 3) | `anime:<animeId>`                        | The top anime's OP/ED, then tracks of anime sharing its genres.                |
| `popular`         | `popular`                                | Fallback only (see below): the popular list minus the last 14 days of plays.   |

- Taste profile: seeds are the user's distinct tracks played in the last 90 days (up
  to 100) plus the tracks of playlists they own and of shared (non-private)
  playlists they liked (up to 100 each); the top artists, anime and genres across
  them. Discovery expands the top 3 of each (weights artist 3, anime 2, genre 1; ties
  keep discovery order, best anime score first).
- Taste clusters are picked greedily from the ranked artists and genres
  (interleaved, 6 of each considered): a seed sharing more than half of its tracks
  with the mixes already picked is skipped, and a kept mix drops the tracks an
  earlier one covers, so mixes stay distinct.
- A mix with fewer than 5 tracks is omitted. With no history, or when nothing
  reaches 5 tracks, `mixes` holds the single `popular` mix.
- Deterministic: every ordering ends in `music.id`, so one state yields one result.
- The computed set (ids only) is one Redis entry per user (`for-you-mixes:<userId>`,
  300 s) shared by the list, detail and save routes; a play made meanwhile shows up
  after the TTL, and a key from the list resolves to the same tracks until then.
