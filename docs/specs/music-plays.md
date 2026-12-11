# Music plays

Append-only log of track plays. It ranks the "popular" system playlist and seeds
"For you" (see `playlists.md`).

## Data

`music_play` (migration `0027`): `id` bigserial PK, `music_id` -> `music` (cascade),
`user_id` nullable -> `user` (cascade; null = anonymous play), `played_at` timestamptz
default now, `source` (`full` | `preview`, CHECK, default `full`). Indexes
`(music_id, played_at)` and `(user_id, played_at)`. Rows are only inserted; deleting a
user or a track removes their plays.

## `POST /api/music/:id/play`

Public (`/api/music` prefix); the session, when present, attaches the play to the user.
Optional body `{ source: 'full' | 'preview' }` (strict, default `full`); an empty
body is fine, so `navigator.sendBeacon` works. Fire it once when playback starts.

| Status | Code               | When                                    |
| ------ | ------------------ | --------------------------------------- |
| 204    | -                  | Play recorded, or deduped (same answer) |
| 400    | `VALIDATION_ERROR` | Invalid id or body                      |
| 404    | `MUSIC_NOT_FOUND`  | Track does not exist (or is adult-only) |
| 429    | `RATE_LIMITED`     | Bucket exhausted, `Retry-After` set     |

Abuse guards:

- Rate limit: `rl:play:ip:<ip>` plus `rl:play:user:<id>` when signed in, 30 per
  60 s window each (`PLAY_RATE_LIMIT`), on top of the general `/api` bucket. Fail-open
  on Redis errors.
- Dedupe: the same actor (user id, or IP when anonymous) and track inside 60 s
  (`PLAY_DEDUPE_WINDOW_SECONDS`) record once, claimed with Redis `SET NX EX`
  (`music-play:<actor>:<musicId>`). A repeat answers `204` without inserting. Fail-open
  on Redis errors (the play is recorded).

## Consumers

- Popular: plays per track over the last 30 days, fallback to MAL `members` under 20
  distinct played tracks; a play ranking shorter than the requested limit is topped up
  from the `members` ranking (played tracks first, no duplicates). `music_play (played_at)`
  is indexed for the 30-day aggregate.
- For you: the user's recent plays seed their taste and the last 14 days are excluded.
