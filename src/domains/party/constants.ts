/**
 * Constants of the party-rooms domain.
 *
 * @module domains/party/constants
 */
import type { PartyMemberRole, PartyRoomAction } from '@party/types'

/** Length of the shareable room code. */
export const ROOM_CODE_LENGTH = 8

/** Room code alphabet: no `0`, `1`, `O`, `I` or `L`, so codes survive being read aloud. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/** Attempts to find a free room code before giving up. */
export const MAX_ROOM_CODE_ATTEMPTS = 5

/** Default and maximum page size of the public room listing. */
export const DEFAULT_ROOM_LIST_LIMIT = 20
export const MAX_ROOM_LIST_LIMIT = 50

/** Seconds without activity after which a room is closed. */
export const ROOM_IDLE_CLOSE_SECONDS = 300

/** Bounds of a room name. */
export const ROOM_NAME_MIN_LENGTH = 1
export const ROOM_NAME_MAX_LENGTH = 80

/** Bounds of a room password (scrypt-hashed, never stored raw). */
export const ROOM_PASSWORD_MIN_LENGTH = 8
export const ROOM_PASSWORD_MAX_LENGTH = 128

/** Seconds between idle-room sweeps. */
export const SWEEP_INTERVAL_SECONDS = 60

/** Sweep lock lifetime; shorter than the interval so a crashed holder never blocks the next sweep. */
export const SWEEP_LOCK_TTL_SECONDS = 55

/** Delay before the first sweep after the sweeper starts. */
export const SWEEP_START_DELAY_MS = 5_000

/** How long a command id is remembered, to answer retries with the same result. */
export const COMMAND_DEDUPE_TTL_SECONDS = 300

/** Most items a room queue can hold. */
export const MAX_QUEUE_ITEMS = 500

/** Most items one `enqueue` command can add. */
export const MAX_ENQUEUE_BATCH = 100

/** Largest JSON size, in bytes, of one queue item's `payload`. */
export const MAX_ITEM_PAYLOAD_BYTES = 2048

/** Lifetime of a room's live state keys; refreshed on every write and heartbeat. */
export const ROOM_STATE_TTL_SECONDS = 21_600

/** Room command lock: lifetime, attempts and pause between attempts. */
export const ROOM_LOCK_TTL_MS = 5_000
export const ROOM_LOCK_RETRIES = 20
export const ROOM_LOCK_RETRY_DELAY_MS = 50

/** Milliseconds between SSE keep-alive comments on a quiet connection. */
export const SSE_HEARTBEAT_MS = 15_000

/** Reconnect delay, in milliseconds, suggested to the browser's EventSource. */
export const SSE_RETRY_MS = 3_000

/**
 * Actions each role may perform.
 *
 * @remarks
 * The host manages the room; a dj drives playback and the queue; a listener
 * only watches. Chat and reactions are not part of this map yet.
 */
export const ROLE_PERMISSIONS: Record<
  PartyMemberRole,
  ReadonlySet<PartyRoomAction>
> = {
  host: new Set<PartyRoomAction>([
    'controlPlayback',
    'editQueue',
    'changeRoles',
    'closeRoom',
  ]),
  dj: new Set<PartyRoomAction>(['controlPlayback', 'editQueue']),
  listener: new Set<PartyRoomAction>(),
}

/** Wrong-password attempts one user may make per room within the window. */
export const JOIN_MAX_FAILURES_PER_USER = 5

/** Wrong-password attempts a room tolerates from everybody within the window. */
export const JOIN_MAX_FAILURES_PER_ROOM = 300

/** Seconds a join-failure counter lives (and a lockout lasts). */
export const JOIN_FAILURE_WINDOW_SECONDS = 15 * 60

/** Most active rooms one user may host at the same time. */
export const MAX_ACTIVE_ROOMS_PER_USER = 3
