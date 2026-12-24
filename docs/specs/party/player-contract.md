# AniParty ↔ unified player contract

For the developer building `unified-media-player` (§2.7, phase F11). This is the
server side of party mode as shipped in `feat/party-rooms`. Authoritative
behavior: [`spec.md`](./spec.md). This note only says how to talk to it.

## Where it differs from the player doc

| Topic     | `unified-media-player.md` | Server                                                                                                       |
| --------- | ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Transport | WebSocket                 | **WebSocket down (SSE fallback) + HTTP POST up** (ARCHITECTURE D9). Fits `QueueTransport { send, onRemote }` |
| Roles     | host / dj / listener      | Same                                                                                                         |
| Kinds     | 4                         | Rooms are kind-agnostic; the server never reads the media kind                                               |
| Queue     | per-client reducer        | **Server-authoritative**: the room owns `items` + `order`; you adapt (see "Room queue")                      |
| Drift     | seek > 0.5 s else ±3 %    | Client-side only; the server just guarantees an authoritative state                                          |

## `QueueTransport` mapping

- `send(command)` → `POST /api/party-rooms/:code/commands` with
  `{ id, baseRevision, type, payload? }`. `actorId`/`issuedAt` may be sent; the
  server ignores them (actor = session, clock = server).
- `onRemote(handler)` → `WebSocket('/api/party-rooms/:code/ws')`, falling back to
  `EventSource('/api/party-rooms/:code/events')` (same origin, session cookie;
  `openStream` in `@party/session` does both). A WebSocket frame is the event's JSON
  envelope; ignore `{ "type": "ping" }`. Handle `command` events; the sender receives its own
  command back too, so dedupe by `data.id`/`data.actorId`.
- Keep `baseRevision` = the last `revision` you saw (SSE `id` / event
  `revision` / `409` `currentRevision`).

## Endpoints (all need a session)

| Method + path                                   | Purpose                                                                |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| `POST /api/party-rooms`                         | create `{ name, accessType?, password?, rolePermissions?, chatMode? }` |
| `GET /api/party-rooms`                          | active public rooms, with previews                                     |
| `GET /api/party-rooms/time`                     | `{ serverTime }` for clock offset / RTT                                |
| `GET /api/party-rooms/:code`                    | room preview + `viewer`                                                |
| `PATCH /api/party-rooms/:code`                  | `{ rolePermissions?, chatMode? }`, host only                           |
| `POST /api/party-rooms/:code/join`              | `{ password? }` → `{ room, role, userId }`                             |
| `POST /api/party-rooms/:code/leave`             | 204                                                                    |
| `POST /api/party-rooms/:code/heartbeat`         | 204, **every 4 minutes**                                               |
| `POST /api/party-rooms/:code/away`              | 204, beacon when the page closes                                       |
| `POST /api/party-rooms/:code/ready`             | `{ uid }`: this device has loaded it, 204                              |
| `POST /api/party-rooms/:code/version`           | `{ uid, key, seconds, isReplacing? }`: the cut this device plays, 204  |
| `POST /api/party-rooms/:code/open`              | `{ path, isReplacing? }`: a playback page was opened → `{ outcome }`   |
| `POST /api/party-rooms/:code/close`             | 204, host only                                                         |
| `GET /api/party-rooms/:code/members`            | members: name, avatar, role, `overrides`                               |
| `PATCH /api/party-rooms/:code/members/:userId`  | `{ role }`, `{ overrides }` or `{ canChat }`, host only                |
| `DELETE /api/party-rooms/:code/members/:userId` | remove for good, host only                                             |
| `POST /api/party-rooms/:code/host`              | `{ userId }`: hand over, host only                                     |
| `POST /api/party-rooms/:code/asks`              | a command to ask for → 201 `{ id }`                                    |
| `POST /api/party-rooms/:code/asks/:askId`       | `{ isAccepted }`, whoever may do it: 204                               |
| `POST /api/party-rooms/:code/chat`              | `{ text }` → 201 the message                                           |
| `POST /api/party-rooms/:code/commands`          | send a command                                                         |
| `GET /api/party-rooms/:code/events`             | SSE stream                                                             |
| `GET /api/party-rooms/:code/ws`                 | WebSocket upgrade, same feed as `events` (Bun server only)             |

## Commands

| `type`       | `payload`                                                  | Needs                                                  |
| ------------ | ---------------------------------------------------------- | ------------------------------------------------------ |
| `play`       | `{ position? }` (optional)                                 | `play` (and `seek` with a position)                    |
| `pause`      | none                                                       | `play`                                                 |
| `seek`       | `{ position }`                                             | `seek`                                                 |
| `rate`       | `{ rate }`                                                 | `rate`                                                 |
| `setCurrent` | `{ uid \| null }` (must be in the queue)                   | `pick`                                                 |
| `next`       | none, or `{ endedUid }` when the item finished             | `skip`; nothing when the item really ended             |
| `previous`   | none                                                       | `skip`                                                 |
| `enqueue`    | `{ items: MediaItem[1..100], position?: 'end' \| 'next' }` | `add` (and `order` for `next`)                         |
| `remove`     | `{ uid }`                                                  | nothing for your own, else `remove`; `skip` if current |
| `move`       | `{ uid, toIndex }`                                         | `order`                                                |
| `clear`      | none (keeps the current item)                              | `remove`                                               |

Every permission has a level: `allow` (send the command), `ask` (send the same body
to `/asks`; an accepted ask runs on the server) or `block`. `/commands` answers `403`
for anything that is not `allow`, with `reason: 'ask_first' | 'missing_permission'`.

Resolve what someone may do with `resolvePermissions` (`@party/policies/permissions`),
the same function the server uses. `position` is seconds
(page index for manga). `queue` is no longer a command type: a body with
`type: 'queue'` is rejected with 400.

## Room queue (what the player must adapt to)

The room queue is **owned and ordered by the server**; clients do not run a
reducer for it. Shuffle, repeat, history and cursor stay **client-local**
(the server only stores `items` and `order`, max 500 items). Mapping from the
player doc's commands:

| Player doc command                            | In a party room                                                              |
| --------------------------------------------- | ---------------------------------------------------------------------------- |
| `enqueue` / `enqueueMany`                     | `enqueue` with `items` (one or many)                                         |
| `playNext`                                    | `enqueue` with `position: 'next'`                                            |
| `playNow`                                     | `enqueue` (`next`) then `setCurrent`, or just `setCurrent` if already queued |
| `remove`, `move`, `clear`                     | same names                                                                   |
| `next` / `previous` / `jumpTo`                | `next` / `previous` / `setCurrent { uid }`                                   |
| `setShuffle` / `setRepeat` / `restoreHistory` | local only, never sent                                                       |

`MediaItem` on the wire: `{ uid, kind: 'episode'|'music'|'trailer'|'manga',
resourceId: '<kind>:<id>', title, subtitle?, artworkUrl?, durationSeconds?,
transition?, context?, payload }`. The server adds `addedBy` (user id) and `adder`
(`{ name, avatar }`) to every item, whatever the client sent. Strict: unknown keys are rejected. `payload`
is an object ≤ 2 KiB. **No URLs anywhere**: a `payload` string containing
`http(s)://` is rejected, and `artworkUrl` must be a relative path or a plain
`https` URL with no query string or fragment. Every client resolves its own
sources from `resourceId`.

Rules the server enforces (violations → `409 PARTY_QUEUE_INVALID`, no revision
consumed): `uid`s are unique in the room; `remove`/`move` target an existing
`uid`; `toIndex` is inside the queue; `next`/`previous` need a non-empty queue;
`setCurrent` needs a `uid` that is queued (or `null`).
Navigation keeps a playing room playing and a paused room paused, and rewinds
to 0. `next` past the last item empties the player (`uid: null`, `idle`).
Removing the current item moves playback to the item that takes its place.

## Events (SSE `event:` name = `type`; WebSocket frame and SSE `data:` = the JSON envelope)

- `room` — `data = { name?, rolePermissions, chatMode }`: on connect and when the host
  changes the rules.
- `members` — `data.action`: `snapshot` (`members[]`), `joined` (`member`), `left`
  (`newHostId?`, `isRemoved?`), `role`, `permissions` (`overrides`), `chat` (`canChat`), `host`
  (`previousHostId`).
- `ask` — `{ action: 'new', ask: { id, userId, permissions, about } }`, then
  `{ action: 'answered', id, answeredBy, outcome: 'accepted' | 'declined' | 'late' }`.
  Unanswered asks expire after 60 s without an event.
- `chat` — `{ action: 'snapshot', messages }` on connect and when the host turns the chat
  back on, then `{ action: 'message', message }`.
- `queue` — snapshot on connect only: `data = { items: MediaItem[] }` in play
  order, `revision` = the room revision.
- `playback` — on connect, when a waiting item starts and when the version is set: `data = { uid, status, positionAt, rate, version? }`.
- `command` — `{ id, actorId, type, payload?, playback?, queue? }`, `revision`
  = the room's new revision. **Apply what it carries, never recompute:**
  `playback` is the new playback state (present whenever the command changed
  it, including `next`, `previous`, `clear` and removing the current item);
  `queue.order` is the new `uid` order (present when `items`/`order` changed).
  Item bodies are never repeated: keep a `uid → MediaItem` map filled from the
  snapshot and from `enqueue` `payload.items`, and drop entries that left
  `order`.
- `closed` — `data.reason`: `host`, `empty` or `idle`. The stream ends.

## Sync recipe

0. `status: 'loading'`: load the item, hold it at `positionAt.position` and
   `POST /ready` every 2 s until `playback` says `playing`. For an episode the host first
   sends `POST /version` `{ uid, key, seconds }`; the others change to a source within 2 s
   of `playback.version.seconds` before they say ready.
1. `GET /time` a few times; keep the lowest-RTT sample → `offset = serverTime +
   rtt/2 − Date.now()`.
2. Target position now = `position + (serverNow − wallClock)/1000 × rate` while
   `status === 'playing'`, else `position`.
3. Drift: if `|target − current| > 0.5 s` seek; otherwise nudge `playbackRate`
   by ±3 % until within tolerance (player doc values; ARCHITECTURE's 2.5 s /
   ±0.08 is superseded).

## Errors you must handle

| Status | `code`                      | Do                                                                                |
| ------ | --------------------------- | --------------------------------------------------------------------------------- |
| 409    | `PARTY_STALE_REVISION`      | read `currentRevision` from details, rebase, resend (new or same id)              |
| 409    | `PARTY_COMMAND_IN_PROGRESS` | the same id is still running, or the room is busy; retry shortly                  |
| 409    | `PARTY_QUEUE_INVALID`       | command did not fit the queue (details.reason); refresh from events, decide again |
| 409    | `PARTY_ASK_GONE`            | answered by someone else, expired, or the room moved on                           |
| 409    | `PARTY_ROOM_CLOSED`         | leave party mode                                                                  |
| 403    | `AUTH_FORBIDDEN`            | role lacks the permission, or wrong room password                                 |
| 404    | `PARTY_ROOM_NOT_FOUND`      | bad code                                                                          |
| 429    | —                           | per-IP 300 / min; asks 5 / 10 s and chat 5 / 5 s per person                       |

## Reconnecting

`EventSource` retries after 3 s. Each reconnect starts with a fresh `room` + `members` +
`queue` + `playback` snapshot; events missed while offline are **not** replayed, so treat
the snapshot as the truth and reset your local state from it.

## Adaptation checklist for the player developer

1. Transport: implement `QueueTransport` over `EventSource` + `POST` (above), not a WebSocket.
2. In party mode, route queue edits to the room commands instead of the local reducer, and render `items` + `order` from the room (snapshot + `command` events).
3. Keep shuffle/repeat/history/cursor local; derive the local play order from the room `order`.
4. Send `heartbeat` every 4 minutes while the stream is open (every 25 s while it is down), and `leave` on exit. The open stream keeps the seat.
5. Never put URLs in `MediaItem.payload` or `artworkUrl` (see rules above).
6. Handle the error table, including `PARTY_QUEUE_INVALID`.
