# Playlists

User playlists, published (shareable) playlists, system playlists and likes.
Schema: `src/lib/db/schemas/playlist.ts` (migration `drizzle/0024_*.sql`).
Owner routes live under `/api/user/playlists*`; public read/search/like
endpoints are a separate task (T6b). The repository already supports them
(`findPublished`, `findPublishedById`, `like`, `unlike`).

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

- Known limitation: the 200-playlists cap is checked without a lock, so concurrent creates can exceed it by one.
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
  `unlike` works at any visibility (a user can always remove their own like).
- System playlists: `owner_kind = 'system'` <=> `user_id IS NULL` <=
  `generator_key IS NOT NULL` (DB CHECKs); always `published`. They are created
  and refreshed only by `upsertSystemPlaylist({generatorKey, name,
  description, musicIds})`, which upserts by `generator_key` and replaces the
  tracks (positions `0..n-1`, duplicates dropped, capped at 1000) in one
  transaction; the same input twice yields the same state. `findPublished`
  includes them; `ownerKind` optionally filters.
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
