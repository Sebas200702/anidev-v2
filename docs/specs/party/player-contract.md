# AniParty ↔ unified player contract

For the developer building `unified-media-player` (§2.7, phase F11). This is the
server side of party mode as shipped in `feat/party-rooms`. Authoritative
behavior: [`spec.md`](./spec.md). This note only says how to talk to it.

## Where it differs from the player doc

| Topic      | `unified-media-player.md` | Server                                                                                |
| ---------- | ------------------------- | ------------------------------------------------------------------------------------- |
| Transport  | WebSocket                 | **SSE down + HTTP POST up** (ARCHITECTURE D9). Fits `QueueTransport { send, onRemote }` |
| Roles      | host / dj / listener      | Same                                                                                  |
| Kinds      | 4                         | Rooms are kind-agnostic; the server never reads the media kind                        |
| Queue      | shared reducer            | `queue` commands are relayed **opaquely** until F0's reducer exists (see below)       |
| Drift      | seek > 0.5 s else ±3 %    | Client-side only; the server just guarantees an authoritative state                   |

## `QueueTransport` mapping

- `send(command)` → `POST /api/party-rooms/:code/commands` with
  `{ id, baseRevision, type, payload? }`. `actorId`/`issuedAt` may be sent; the
  server ignores them (actor = session, clock = server).
- `onRemote(handler)` → `EventSource('/api/party-rooms/:code/events')` (same
  origin, session cookie). Handle `command` events; the sender receives its own
  command back too, so dedupe by `data.id`/`data.actorId`.
- Keep `baseRevision` = the last `revision` you saw (SSE `id` / event
  `revision` / `409` `currentRevision`).

## Endpoints (all need a session)

| Method + path                                   | Purpose                                     |
| ----------------------------------------------- | ------------------------------------------- |
| `POST /api/party-rooms`                         | create `{ name, accessType?, password? }`   |
| `GET /api/party-rooms`                          | active public rooms                         |
| `GET /api/party-rooms/time`                     | `{ serverTime }` for clock offset / RTT     |
| `GET /api/party-rooms/:code`                    | public room                                 |
| `POST /api/party-rooms/:code/join`              | `{ password? }` → `{ room, role }`          |
| `POST /api/party-rooms/:code/leave`             | 204                                         |
| `POST /api/party-rooms/:code/heartbeat`         | 204, **every 25 s**                         |
| `POST /api/party-rooms/:code/close`             | 204, host only                              |
| `GET /api/party-rooms/:code/members`            | members and roles                           |
| `PATCH /api/party-rooms/:code/members/:userId`  | `{ role: 'dj' \| 'listener' }`, host only   |
| `POST /api/party-rooms/:code/commands`          | send a command                              |
| `GET /api/party-rooms/:code/events`             | SSE stream                                  |

## Commands

| `type`       | `payload`                  | Needs      |
| ------------ | -------------------------- | ---------- |
| `play`       | `{ position? }` (optional) | playback   |
| `pause`      | none                       | playback   |
| `seek`       | `{ position }`             | playback   |
| `rate`       | `{ rate }`                 | playback   |
| `setCurrent` | `{ uid \| null }`          | playback   |
| `queue`      | any object ≤ 8 KiB, **no URLs** | edit queue |

Host: everything. DJ: playback + queue. Listener: none. `position` is seconds
(page index for manga). Never put a signed or media URL in any payload: every
client resolves its own sources from `MediaItem.resourceId`.

## Events (SSE `event:` name = `type`; JSON body = the envelope)

- `members` — `data.action`: `snapshot` (`members[]`), `joined`, `left`
  (`newHostId?`), `role`.
- `playback` — snapshot on connect only: `data = { uid, status, positionAt, rate }`.
- `command` — `{ id, actorId, type, payload?, playback? }`, `revision` = the
  room's new revision. Playback commands carry the new `playback` state: apply
  it instead of recomputing.
- `closed` — `data.reason`: `host`, `empty` or `idle`. The stream ends.

## Sync recipe

1. `GET /time` a few times; keep the lowest-RTT sample → `offset = serverTime +
   rtt/2 − Date.now()`.
2. Target position now = `position + (serverNow − wallClock)/1000 × rate` while
   `status === 'playing'`, else `position`.
3. Drift: if `|target − current| > 0.5 s` seek; otherwise nudge `playbackRate`
   by ±3 % until within tolerance (player doc values; ARCHITECTURE's 2.5 s /
   ±0.08 is superseded).

## Errors you must handle

| Status | `code`                       | Do                                                       |
| ------ | ---------------------------- | -------------------------------------------------------- |
| 409    | `PARTY_STALE_REVISION`       | read `currentRevision` from details, rebase, resend (new or same id) |
| 409    | `PARTY_COMMAND_IN_PROGRESS`  | the same id is still running; retry shortly              |
| 409    | `PARTY_ROOM_CLOSED`          | leave party mode                                         |
| 403    | `AUTH_FORBIDDEN`             | role lacks the permission, or wrong room password        |
| 404    | `PARTY_ROOM_NOT_FOUND`       | bad code                                                 |
| 429    | —                            | shared per-IP bucket: 300 / min                          |

## Reconnecting

`EventSource` retries after 3 s. Each reconnect starts with a fresh `members` +
`playback` snapshot; events missed while offline are **not** replayed, so treat
the snapshot as the truth and reset your local state from it.

## Open point for F0

When the shared queue reducer lands, the server will apply it to keep a queue
snapshot for late joiners (task T8). Until then late joiners get members and
playback only, and `queue` commands are relayed, not stored.
