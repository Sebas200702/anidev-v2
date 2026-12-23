/**
 * Constants of the party-rooms domain.
 *
 * @module domains/party/constants
 */
import type {
  PartyPermission,
  PartyPermissionLevel,
  PartyPermissionLevels,
  PartyRolePermissions,
} from '@party/types'

export * from './constants-presence'

/** Length of the shareable room code. */
export const ROOM_CODE_LENGTH = 8

/** Room code alphabet: no `0`, `1`, `O`, `I` or `L`, so codes survive being read aloud. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/** Attempts to find a free room code before giving up. */
export const MAX_ROOM_CODE_ATTEMPTS = 5

/** Default and maximum page size of the public room listing. */
export const DEFAULT_ROOM_LIST_LIMIT = 20
export const MAX_ROOM_LIST_LIMIT = 50

/** Bounds of a room name. */
export const ROOM_NAME_MIN_LENGTH = 1
export const ROOM_NAME_MAX_LENGTH = 80

/** Bounds of a room password (scrypt-hashed, never stored raw). */
export const ROOM_PASSWORD_MIN_LENGTH = 8
export const ROOM_PASSWORD_MAX_LENGTH = 128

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

/** Every permission, in the order the interface lists them. */
export const PARTY_PERMISSIONS: readonly PartyPermission[] = [
  'add',
  'order',
  'remove',
  'play',
  'skip',
  'pick',
  'seek',
  'rate',
]

/** The three levels of a permission, from most to least. */
export const PERMISSION_LEVELS: readonly PartyPermissionLevel[] = [
  'allow',
  'ask',
  'block',
]

/** The same level for every permission, except the ones in `except`. */
export const levelsOf = (
  level: PartyPermissionLevel,
  except: Partial<PartyPermissionLevels> = {}
): PartyPermissionLevels => ({
  ...(Object.fromEntries(
    PARTY_PERMISSIONS.map((name) => [name, level])
  ) as PartyPermissionLevels),
  ...except,
})

/**
 * What the roles of a new room may do.
 *
 * @remarks
 * Must match the default of `party_room.role_permissions`.
 */
export const DEFAULT_ROLE_PERMISSIONS: PartyRolePermissions = {
  dj: levelsOf('allow'),
  listener: levelsOf('block', { add: 'allow', play: 'ask', skip: 'ask' }),
}

/**
 * Share of an item's length after which "it ended" is believed from anyone.
 * Catalog lengths are rounded to minutes, so the real end can come earlier.
 */
export const ENDED_MIN_PROGRESS = 0.9

/** Wrong-password attempts one user may make per room within the window. */
export const JOIN_MAX_FAILURES_PER_USER = 5

/** Wrong-password attempts a room tolerates from everybody within the window. */
export const JOIN_MAX_FAILURES_PER_ROOM = 300

/** Seconds a join-failure counter lives (and a lockout lasts). */
export const JOIN_FAILURE_WINDOW_SECONDS = 15 * 60

/** Most active rooms one user may host at the same time. */
export const MAX_ACTIVE_ROOMS_PER_USER = 3

/** People shown by name or picture in a room preview. */
export const ROOM_PREVIEW_PEOPLE = 5

/** Longest chat message. */
export const CHAT_TEXT_MAX_LENGTH = 500

/** Messages a room remembers for whoever comes in later. */
export const CHAT_HISTORY_LENGTH = 100

/** Messages one person may send within {@link CHAT_WINDOW_SECONDS}. */
export const CHAT_MAX_PER_WINDOW = 5
export const CHAT_WINDOW_SECONDS = 5

/** Asks one person may send within {@link ASK_WINDOW_SECONDS}. */
export const ASK_MAX_PER_WINDOW = 5
export const ASK_WINDOW_SECONDS = 10

/** How long an ask waits for an answer. */
export const ASK_LIFETIME_SECONDS = 60

/** Milliseconds between application pings on a quiet room WebSocket. */
export const WS_PING_MS = 25_000

/** The ping frame; clients ignore it and use it to see the socket is alive. */
export const WS_PING_FRAME = '{"type":"ping"}'

/** Close codes of the room WebSocket (RFC 6455 and IANA registry). */
export const WS_CLOSE_NORMAL = 1000
export const WS_CLOSE_SERVER_ERROR = 1011
export const WS_CLOSE_TRY_AGAIN_LATER = 1013
