# party Specification

## Purpose

AniParty: synchronized watch/listen rooms for every media kind (episode, music,
trailer, manga). The server owns room membership, roles, a single ordered
stream of commands and the authoritative playback state; clients own rendering
and drift correction.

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
- **THEN** the response is `200` with `{ room, role: "listener", userId }`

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

#### Scenario: Without an account

- **WHEN** an anonymous (guest) session creates a room or joins one
- **THEN** the response is `401 AUTH_REQUIRED`, and the lobby dialog and the room's
  door offer to create an account or sign in and come back
- **AND** joining from the lobby, by code or by picking a public room, leads to
  creating an account and then into that room

#### Scenario: One lobby for everybody

- **WHEN** `/party` is requested without `code`
- **THEN** the HTML is the same for every visitor, and the browser decides from
  the session which room links and which side of the create dialog to show
- **AND** until the session is known, or without JavaScript, rooms link to their
  page, whose door serves anybody; if the lookup fails the form stays, and the
  API refuses to create a room without an account
- **AND WHEN** `code` is given, the server resolves the session and redirects

### Requirement: Room preview

Every listed room and `GET /:code` SHALL carry `memberCount`, up to 5 `people`
(`name`, `avatar`; host first), `nowPlaying` (title, artwork, length, position,
`isPlaying`) and `upNext` (`title`, `count`). A room whose live state cannot be
read SHALL still be listed, with both as `null`. `GET /:code` SHALL add
`viewer: { role, isRemoved }`, so the door of a room can be drawn before joining.

### Requirement: Room cards

The door and the invitation SHALL be drawn as tickets. The door's ticket shows
what plays, the room, who is inside, the code, how one gets in and the way in;
a closed room, or one the person was removed from, shows a void ticket that
leads to the open rooms. Open rooms are tiles from `md` up and rows on a phone.
A queue row SHALL say who added it in its meta line ("Added by you" for one's
own), and a song or chapter row links to its page.

### Requirement: Roles and permissions

Members SHALL have one role: `host`, `dj` or `listener`. What they may do is a
set of permissions: `add` (queue content), `order` (change the order), `remove`
(take out what others added, or clear), `play` (play and pause), `skip` (next
and previous), `pick` (choose what plays), `seek` and `rate`.

- The host SHALL have all of them, always.
- A DJ and a listener SHALL have what the room gives their role
  (`rolePermissions`). A new room allows DJs everything; listeners add, ask for
  `play` and `skip`, and the rest is blocked, unless it was created with other `rolePermissions`.
- The host MAY change single permissions of one person (`overrides`), which win
  over the role in both directions. Changing the room's roles SHALL keep them;
  changing the person's role SHALL drop them.

Only the host SHALL change room permissions (`PATCH /:code`), a person's role or
`overrides` (`PATCH /:code/members/:userId`), remove someone
(`DELETE /:code/members/:userId`), hand the room over (`POST /:code/host`) or
close it. None of them SHALL ever target the host. A caller without the
permission SHALL get `403`.

#### Scenario: Taking back your own

- **WHEN** a member without `remove` removes an item they added
- **THEN** it is removed
- **AND WHEN** they remove somebody else's
- **THEN** the response is `403`

#### Scenario: Removing what is playing

- **WHEN** a member without `skip` removes the current item
- **THEN** the response is `403`, even when they added it

#### Scenario: Playing next

- **WHEN** a member with `add` but without `order` enqueues with
  `position: 'next'`
- **THEN** the response is `403`

#### Scenario: A removed person

- **WHEN** the host removes someone and they join again
- **THEN** the response is `403`, with or without the right password

#### Scenario: Handing the room over

- **WHEN** the host makes another member host
- **THEN** that member is host and the old host stays as a DJ

### Requirement: Asking

Every permission SHALL have one of three levels: `allow`, `ask` or `block`.
`POST /:code/asks` SHALL take a command, as `/commands` does, whose permissions are all
`allow` or `ask` for the caller (`403` otherwise), keep it for 60 seconds, announce an
`ask` event and answer `201 { id }`. One person may ask 5 times every 10 seconds
(`429`). `POST /:code/asks/:askId` with `{ isAccepted }` SHALL be open to members who have
every permission of the ask at `allow`; only the first answer counts.

#### Scenario: Saying yes

- **GIVEN** a listener who asked to queue a song
- **WHEN** a DJ accepts
- **THEN** the song is queued on the room's current revision, added by the listener

#### Scenario: Too late

- **GIVEN** a listener who asked to skip an item
- **WHEN** somebody accepts after the room moved to another item
- **THEN** the response is `409 PARTY_ASK_GONE` and nothing is skipped

#### Scenario: Blocked in between

- **WHEN** an ask is accepted after the host blocked that permission for the asker
- **THEN** the response is `403` and nothing happens

### Requirement: Chat

Members SHALL read and write in the room with `POST /:code/chat` (`{ text }`, 1 to 500
characters, `201`). The host SHALL choose `chatMode`: `everyone`, `picked` (the host
and the people with `canChat: true`) or `off`; `canChat: false` silences one person in
any mode, and the host may always write unless the chat is off. The last 100 messages are
sent on connect and disappear with the room. 5 messages every 5 seconds per person (`429`).

#### Scenario: Not picked

- **GIVEN** a room whose `chatMode` is `picked`
- **WHEN** a member the host did not pick writes
- **THEN** the response is `403`, and they keep reading everything

### Requirement: Membership lifecycle

`POST /:code/leave` SHALL remove the caller (`204`). If the host leaves, the
oldest remaining member SHALL become host in the same transaction; if nobody
remains, the room SHALL close. `POST /:code/heartbeat` SHALL refresh the
member's and the room's activity (`204`; `403` for a non-member). Clients SHOULD
send it every 4 minutes, and every 25 seconds while their event stream is down. `POST /:code/close` SHALL close the room (`204`; host
only). Closing SHALL drop the live playback state and announce `closed`.

#### Scenario: The host leaves

- **WHEN** the host leaves a room with two other members
- **THEN** the member who joined first is host and the other keeps their role

#### Scenario: The last member leaves

- **WHEN** the only member leaves
- **THEN** the room is closed

### Requirement: Room feedback

The client SHALL tell the outcome of an action in the shared toaster and ask
in the shared confirmation. Failures (a command that did not reach the room, a
change of role, level or rules, an ask) SHALL offer `Retry`, except where it
would replay a stale position. What others do SHALL update one toast that
never pushes out an `Undo` or an error; one's own actions SHALL NOT be told
back. Removing one's own queue item SHALL offer `Undo`; removing somebody
else's or clearing the queue SHALL ask first. `Undo` adds the items again with
the room's commands, so they count as added by whoever pressed it, and SHALL
be left out when their places cannot be restored. Making someone host,
removing them and closing the room SHALL ask first; a change of role, a reset
or a listener preset SHALL ask only when custom permissions would be lost.

#### Scenario: The host leaves from the player

- **WHEN** the host closes the floating player or swipes the mobile bar away
- **THEN** they get the same question as from the room's header
- **AND WHEN** they cancel
- **THEN** the player and the room stay as they were

#### Scenario: A guest leaves

- **WHEN** a member who is not the host leaves
- **THEN** they are asked to confirm, and once they do they may join again
- **AND WHEN** they cancel
- **THEN** they stay in the room

#### Scenario: Going to another room

- **WHEN** a member of a room enters or creates another one
- **THEN** they get the same question as when leaving, before anything is
  created or joined
- **AND WHEN** they cancel
- **THEN** they stay, and no new room is left behind
- **AND WHEN** the new room refuses them
- **THEN** they keep the one they had

### Requirement: Idle closing

A room with no activity for more than 5 minutes SHALL be closed, its playback
state dropped and `closed` (`reason: "idle"`) announced. Activity is an open
event stream, a heartbeat or an accepted command. A sweeper SHALL run in the server process (first sweep
shortly after the first room request, then every 60 seconds) under a short
Dragonfly lock so several instances do not sweep at once. The room's clock runs on the server: a host or
member who loses the connection does not pause anybody, and comes back to where
the room is.

#### Scenario: A quiet room

- **WHEN** nobody has a stream open or sends a heartbeat or command for more than 5 minutes
- **THEN** the next sweep closes the room and the members' streams receive
  `closed`

### Requirement: Command sequencing

`POST /api/party-rooms/:code/commands` SHALL accept
`{ id, baseRevision, type, payload? }` where `type` is one of `play`, `pause`,
`seek`, `rate`, `setCurrent`, `next`, `previous`, `enqueue`, `remove`, `move` or
`clear`. Each needs its permission (see the player contract). The server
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

### Requirement: People who are gone

The same sweep SHALL take out members of open rooms not heard of for more than
120 seconds (240 for the host), as if they had left, announcing `left` with
`isLost: true` and ending their stream. `POST /:code/away` (`204`), sent as a
beacon when the page closes, SHALL leave 40 seconds instead, so a reload fits.
A join, a heartbeat or an open event stream SHALL count as being heard of. The
server SHALL refresh everyone with an open stream in one write every 30 seconds;
the stream of a page that said it closed does not count, unless the person has
another one. A stream not confirmed by a heartbeat for 10 minutes SHALL be closed:
a device that vanished does not reconnect. Someone taken out this way MAY
join again under the rules of the room.

#### Scenario: Closing the app

- **WHEN** a listener closes the tab without leaving
- **THEN** a sweep takes them out within about two minutes
- **AND WHEN** nobody else is in the room
- **THEN** the room closes

### Requirement: Starting together

A new current item other than a chapter SHALL wait at its first second with
`status: "loading"`. `POST /:code/ready` `{ uid }` (`204`) reports that the
caller's device has loaded it. The server SHALL switch to `playing`, anchored at
that moment, and send a `playback` event with a new revision once every member
reported, or 8 seconds after the first one. Clients SHALL repeat the report every
2 seconds while the room waits. `play` starts a waiting room at once.

#### Scenario: Somebody is slow

- **WHEN** one of three devices has not loaded the episode 8 seconds after the
  first one did
- **THEN** the room starts and that device joins at the room's second

### Requirement: One cut of the episode per room

Servers and dubs of one episode may be cut differently, so the same second is
another scene. The playback state MAY carry `version: { key, seconds }`: the
language option and the length of the host's source. `POST /:code/version`
`{ uid, key, seconds, isReplacing? }` (`204`) proposes it. While the room waits
to start the server SHALL take only the host's; if it started without one, the
first member's. A set version SHALL only be replaced by the host with
`isReplacing`, sent when nothing of that length plays any more. It SHALL go away
when another item is on. After it is set, the `ready` reports count from zero.

Clients SHALL only play sources within 2 seconds of that length. The others stay
visible, off, with the reason. `GET /api/anime/:malId/episodes/:number/durations`
(session required) answers the length of each source, read from its playlist or
its mp4 header and remembered for 24 hours; a source that could not be measured
is checked when it opens. Failover SHALL stay inside the room's cut, first in the
language, then in another one; when none plays, the device plays another cut and
says so.

#### Scenario: A dub with another cut

- **WHEN** the host watches Japanese (1453 s) and a guest prefers the English dub
  (1473 s)
- **THEN** the guest enters with the host's version and the English dub is off

#### Scenario: The host's servers die

- **WHEN** no source of the room's length plays for the host
- **THEN** the host opens another cut and the whole room changes to it

### Requirement: Playback state

The server SHALL keep one playback state per room in Dragonfly, shaped
`{ uid, status, positionAt: { position, wallClock }, rate, version? }`, with no media
URLs.
Only `status: "playing"` advances; position at any time is
`position + (now − wallClock) × rate`. Every playback command SHALL re-anchor
`positionAt` at the server clock: `play` resumes (or jumps to `payload.position`),
`pause` freezes the position reached, `seek` moves it, `rate` re-anchors then
changes speed, `setCurrent` switches item, rewinds and plays it once loaded
(`uid: null` → `idle`). Playback ticks SHALL NOT write to PostgreSQL. The state SHALL expire
with the room's idle window.

#### Scenario: Pausing a playing room

- **WHEN** a room has played for 10 seconds from position 10 and a DJ pauses it
- **THEN** the state is `paused` at position 20 anchored at the server clock

### Requirement: WebSocket stream

`GET /api/party-rooms/:code/ws` SHALL carry the same feed as the event stream over
a Bun-native WebSocket (`Bun.serve` `websocket` handler, `server.upgrade`). The
handshake runs through the same pipeline and the same checks as `events`
(session `401`, non-member `403`, unknown `404`, closed `409`) and counts against
the same `rl:party:<ip>` rate-limit bucket; a plain `GET` without `Upgrade:
websocket` is `426` and a handshake whose `Origin` host differs from the request
host is `403`. Each text frame SHALL be the JSON envelope of one event (the same
payload as the SSE `data:` line, frames `retry:` and keep-alive excluded) in the
same order: `room`, `members`, `chat`, `queue` and `playback` snapshots, then live
events, with events published between subscribing and the snapshot flushed after
it. The server SHALL send `{"type":"ping"}` every 25 seconds, ignored by clients, and
close with `1000` when the feed ends (`closed`, own `left`, no longer a member),
`1013` for a client too slow to drain its queue, `1011` on a server error and
`1012` on shutdown (`SIGTERM` stops accepting connections first). The socket is
read-only: commands remain `POST`s. Cross-container fan-out stays on Dragonfly
pub/sub.

The client SHALL prefer the WebSocket and reconnect with exponential backoff and
jitter (1 s doubling to 30 s), at once on `1012`, resynchronizing from the snapshot.
It SHALL hand over to the SSE stream when the socket never opens, when the server
ends the feed with `1000`, after three refused handshakes following a good session,
and when `WebSocket` is unavailable; a socket silent for 65 s is closed and retried, and a
handshake not answered in 5 s counts as refused.

#### Scenario: Server restart

- **WHEN** the server shuts down while a client has the socket open
- **THEN** the client receives close code `1012`, reconnects within a second and
  receives a fresh snapshot

### Requirement: Event stream

`GET /api/party-rooms/:code/events` SHALL stream Server-Sent Events to members
of an active room (`403` for non-members, `409` when closed). The first frames
SHALL be `retry: 3000`, a `room` and a `members` snapshot and, when stored, a `playback`
snapshot; live `command`, `room`, `members`, `ask` and `closed` events SHALL follow, and the
stream SHALL end after `closed`. An event's SSE `id` is the room revision when
it has one. A keep-alive comment SHALL be sent every 15 seconds. Events
published between subscribing and the snapshot SHALL NOT be lost. Reconnecting
clients receive a fresh snapshot; missed events are not replayed.

Only current members SHALL receive events: the membership is checked again once
subscribed, a stream ends with its user's own `left` event, and should that event
be lost, within 30 seconds of the user no longer being a member. It is not looked
up before each event.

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
Stored items SHALL carry `addedBy`, stamped from the session; a client that sends
it SHALL be rejected. The room's order is the only order: shuffle and repeat do
not apply inside a room.

#### Scenario: Enqueue next

- **WHEN** a DJ enqueues items with `position: 'next'`
- **THEN** they are inserted right after the current item, in the given order,
  and the current item keeps playing

#### Scenario: Enqueue and play now

- **WHEN** a member with `add` and `pick` enqueues items with `position: 'now'`
- **THEN** they are inserted right after the current item and the first of them
  becomes current from 0 and plays once loaded

#### Scenario: Opening the page of something while in a room

- **WHEN** a member goes to the playback page of an episode, chapter or song, by a
  link or by its address
- **THEN** their client goes to the room's page instead, without requesting that
  page when it was a link, and sends `POST /:code/open` `{ path }`
- **AND** the server puts it on (`playing`), adds it to the queue when the member
  may add but not pick (`queued`), asks for it (`asked`), or answers `blocked`
  with the missing `permission`
- **AND WHEN** they go back or forward to such a page
- **THEN** they land in the room and nothing changes in it

#### Scenario: What goes on by itself

- **GIVEN** a host whose queue preferences line up the next episodes or chapters
- **WHEN** the room is on one of them
- **THEN** the host's client adds the ones that follow, marked `origin: "auto"`
- **AND** items people add go before them, and putting something else on drops
  them

#### Scenario: Navigation

- **WHEN** a member with `skip` sends `next`
- **THEN** playback switches to the following item rewound to 0, staying
  `playing` if it was, and the `command` event carries the new `playback`
- **AND** `next` past the last item empties the player (`uid: null`, `idle`)

#### Scenario: The item ends

- **WHEN** any member sends `next` with `payload: { endedUid }` for the current
  item and the room is at 90 % of its length or later
- **THEN** playback moves on, whatever their permissions
- **AND WHEN** the item is not at its end, or its length is unknown
- **THEN** the command needs `skip`
- **AND WHEN** a second member reports the same ending
- **THEN** the response is `409 PARTY_QUEUE_INVALID` and nothing is skipped

#### Scenario: The first item

- **WHEN** something is enqueued while nothing is current
- **THEN** its first item becomes current and plays

#### Scenario: Clearing

- **WHEN** a member with `remove` sends `clear`
- **THEN** everything but the current item is removed

#### Scenario: Removing the current item

- **WHEN** the current item is removed
- **THEN** playback moves to the item that takes its place, or empties the
  player when it was last

#### Scenario: Invalid queue command

- **WHEN** a command targets an unknown `uid`, repeats a `uid`, overflows the
  queue, or sets a current item that is not queued
- **THEN** the response is `409 PARTY_QUEUE_INVALID` and no revision is consumed

## Out of scope

Reactions and polls.
