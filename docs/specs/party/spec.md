# party Specification

## Purpose

AniParty: synchronized watch/listen rooms for every media kind (episode, music,
trailer, manga). The server owns room membership, roles, a single ordered
stream of commands and the authoritative playback state; clients own rendering
and drift correction. Backend only: the room UI lives in the unified player.

## Requirements

### Requirement: Room access

The system SHALL let a signed-in user create a room (`POST /api/party-rooms`,
`201`) with a `name` (1–80 chars) and an `accessType` of `public` (default),
`invite` or `password`. A `password` room SHALL require a password (8–128
chars) and a room of any other type SHALL reject one with `400`. The password
SHALL be stored only as a scrypt hash and SHALL never appear in any response.
Rooms SHALL be addressed by an 8-character `code` (case-insensitive, no `0`,
`1`, `O`, `I`, `L`); the internal id SHALL never be exposed. The creator SHALL
become the room's only host.

#### Scenario: Creating a password room

- **WHEN** a user creates a room with `accessType: "password"` and no password
- **THEN** the response is `400` and no room exists

#### Scenario: Joining a password room

- **WHEN** a non-member joins with a missing or wrong password
- **THEN** the response is `403` and they are not added
- **AND WHEN** they join with the right password
- **THEN** the response is `200` with `{ room, role: "listener" }`

#### Scenario: Guessing a room password

- **WHEN** a non-member sends more than 5 attempts for one room within 15
  minutes (a correct password clears the counter), or a room has collected 300
  wrong guesses from anybody within 15 minutes
- **THEN** further joins of that user (or, for the room-wide cap, of every user
  who already failed once) answer `429 RATE_LIMITED` with `Retry-After` until
  the window expires
- **AND** a user with no earlier failure is never blocked by the room-wide cap,
  and existing members re-entering are never throttled

#### Scenario: Too many rooms

- **WHEN** a user who currently hosts 3 active rooms creates another
- **THEN** the response is `409 PARTY_ROOM_LIMIT_EXCEEDED` and no room is created
- **AND** the cap holds under parallel creates (enforced under a per-user
  advisory lock); closing a room, or leaving it so the host role passes to
  someone else, frees a slot

#### Scenario: Re-entering

- **WHEN** an existing member joins again, with or without the password
- **THEN** the response is `200` and their role is unchanged

#### Scenario: Unknown or closed room

- **WHEN** the code matches no room
- **THEN** the response is `404 PARTY_ROOM_NOT_FOUND`
- **AND WHEN** the room is closed
- **THEN** joining answers `409 PARTY_ROOM_CLOSED`

`GET /api/party-rooms` SHALL list active `public` rooms newest first
(`limit` 1–50, default 20). Every `/api/party-rooms` route SHALL require a
session (`401` otherwise).

### Requirement: Roles and permissions

Members SHALL have one role: `host`, `dj` or `listener`. A host SHALL be able to
control playback, edit the queue, change roles and close the room; a DJ SHALL be
able to control playback and edit the queue; a listener SHALL only observe. Only
the host SHALL change roles (`PATCH /api/party-rooms/:code/members/:userId` with
`dj` or `listener`); the host role SHALL never be assignable this way. A caller
without the permission SHALL get `403`.

#### Scenario: A DJ tries to promote someone

- **WHEN** a DJ changes another member's role
- **THEN** the response is `403`

#### Scenario: Changing the host's role

- **WHEN** the host targets themselves
- **THEN** the response is `403` and they stay host

### Requirement: Membership lifecycle

`POST /:code/leave` SHALL remove the caller (`204`). If the host leaves, the
oldest remaining member SHALL become host in the same transaction; if nobody
remains, the room SHALL close. `POST /:code/heartbeat` SHALL refresh the
member's and the room's activity (`204`; `403` for a non-member). Clients SHOULD
send it every 25 seconds. `POST /:code/close` SHALL close the room (`204`; host
only). Closing SHALL drop the live playback state and announce `closed`.

#### Scenario: The host leaves

- **WHEN** the host leaves a room with two other members
- **THEN** the member who joined first is host and the other keeps their role

#### Scenario: The last member leaves

- **WHEN** the only member leaves
- **THEN** the room is closed

### Requirement: Idle closing

A room with no activity for more than 5 minutes SHALL be closed, its playback
state dropped and `closed` (`reason: "idle"`) announced. Activity is a heartbeat
or an accepted command. A sweeper SHALL run in the server process (first sweep
shortly after the first room request, then every 60 seconds) under a short
Dragonfly lock so several instances do not sweep at once. Members are not
evicted for missed heartbeats.

#### Scenario: A quiet room

- **WHEN** nobody sends a heartbeat or command for more than 5 minutes
- **THEN** the next sweep closes the room and the members' streams receive
  `closed`

### Requirement: Command sequencing

`POST /api/party-rooms/:code/commands` SHALL accept
`{ id, baseRevision, type, payload? }` where `type` is one of `play`, `pause`,
`seek`, `rate`, `setCurrent`, `next`, `previous` (permission: control playback)
or `enqueue`, `remove`, `move`, `clear` (permission: edit queue). The server
SHALL take the actor from the session and stamp its own clock, ignoring any
client `actorId` or `issuedAt`. The room revision SHALL advance by one per
accepted command through a single compare-and-set against `baseRevision`; of N
concurrent commands on the same revision exactly one SHALL win. Reading the live
state, advancing the revision and writing the new state SHALL happen under a
per-room lock, so no command's write is lost. A command that does not fit the
queue SHALL be rejected with `409 PARTY_QUEUE_INVALID` before the revision
advances. The response SHALL be `200 { revision, isDuplicate }`.

#### Scenario: Stale command

- **WHEN** a command's `baseRevision` is behind the room
- **THEN** the response is `409 PARTY_STALE_REVISION` and its details carry
  `currentRevision`
- **AND** the command id can be reused after rebasing

#### Scenario: Retried command

- **WHEN** the same member resends a command id that was already accepted
- **THEN** the response is `200` with the original `revision` and
  `isDuplicate: true`, and nothing is applied again

#### Scenario: Command ids are per member

- **WHEN** two members send the same command id
- **THEN** both are processed independently

#### Scenario: Closed room

- **WHEN** a command is sent to a closed room
- **THEN** the response is `409 PARTY_ROOM_CLOSED`

### Requirement: Playback state

The server SHALL keep one playback state per room in Dragonfly, shaped
`{ uid, status, positionAt: { position, wallClock }, rate }`, with no media URLs.
Only `status: "playing"` advances; position at any time is
`position + (now − wallClock) × rate`. Every playback command SHALL re-anchor
`positionAt` at the server clock: `play` resumes (or jumps to `payload.position`),
`pause` freezes the position reached, `seek` moves it, `rate` re-anchors then
changes speed, `setCurrent` switches item, rewinds and pauses (`uid: null` →
`idle`). Playback ticks SHALL NOT write to PostgreSQL. The state SHALL expire
with the room's idle window.

#### Scenario: Pausing a playing room

- **WHEN** a room has played for 10 seconds from position 10 and a DJ pauses it
- **THEN** the state is `paused` at position 20 anchored at the server clock

### Requirement: Event stream

`GET /api/party-rooms/:code/events` SHALL stream Server-Sent Events to members
of an active room (`403` for non-members, `409` when closed). The first frames
SHALL be `retry: 3000`, a `members` snapshot and, when stored, a `playback`
snapshot; live `command`, `members` and `closed` events SHALL follow, and the
stream SHALL end after `closed`. An event's SSE `id` is the room revision when
it has one. A keep-alive comment SHALL be sent every 15 seconds. Events
published between subscribing and the snapshot SHALL NOT be lost. Reconnecting
clients receive a fresh snapshot; missed events are not replayed.

Only current members SHALL receive events: each live event is delivered only
after re-checking the user's membership, and a stream ends as soon as its user
leaves (their own `left` event) or is no longer a member.

#### Scenario: A member leaves with the stream open

- **WHEN** a member leaves the room while their event stream is still open
- **THEN** the stream is closed and later `command` events are never delivered
  to it

#### Scenario: A late joiner

- **WHEN** a member opens the stream while a track is playing
- **THEN** they receive the member list, the queue and the current playback state before
  any live event

### Requirement: Clock sync

`GET /api/party-rooms/time` SHALL return `{ serverTime }` in epoch milliseconds,
uncached, so clients can estimate clock offset and round trip.

### Requirement: Rate limiting

`/api/party-rooms` and everything below it SHALL share one per-IP bucket
(`rl:party:<ip>`, 300 requests per minute), apart from the general API budget.

### Requirement: Room queue

The server SHALL own the room queue as `items` plus an `order` of unique `uid`s
(at most 500), stored in Dragonfly next to the playback state with the same
refreshed expiry, and dropped when the room closes. Items SHALL be strict
`MediaItem` DTOs (`uid`, `kind` in `episode|music|trailer|manga`, `resourceId`
prefixed by the kind, `title`, optional `subtitle`, `artworkUrl`,
`durationSeconds`, `transition`, `context`, and an object `payload` of at most
2 KiB). No item SHALL carry a URL: a `payload` string containing `http(s)://` or
an `artworkUrl` that is not a relative path or a plain `https` URL without query
or fragment SHALL be rejected. One `enqueue` SHALL add at most 100 items.
Shuffle, repeat, history and cursor SHALL stay client-local.

#### Scenario: Enqueue next

- **WHEN** a DJ enqueues items with `position: 'next'`
- **THEN** they are inserted right after the current item, in the given order,
  and the current item keeps playing

#### Scenario: Navigation

- **WHEN** a member with control sends `next`
- **THEN** playback switches to the following item rewound to 0, staying
  `playing` if it was, and the `command` event carries the new `playback`
- **AND** `next` past the last item empties the player (`uid: null`, `idle`)

#### Scenario: Removing the current item

- **WHEN** the current item is removed
- **THEN** playback moves to the item that takes its place, or empties the
  player when it was last

#### Scenario: Invalid queue command

- **WHEN** a command targets an unknown `uid`, repeats a `uid`, overflows the
  queue, or sets a current item that is not queued
- **THEN** the response is `409 PARTY_QUEUE_INVALID` and no revision is consumed

## Out of scope

Chat, reactions and polls (separate change).
