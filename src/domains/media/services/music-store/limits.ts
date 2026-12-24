/**
 * Knobs of the music store.
 *
 * @module domains/media/services/music-store/limits
 * @remarks
 * Measured on 2026-12-24: the upstream host answers `503` to all but one
 * request every 4-5 s after a few in a row, and several connections bring no
 * more than one. So a file is asked for once, in one long download.
 */

/** Smallest piece tracked as downloaded. */
export const UNIT_BYTES = 64 * 1024

/** Simultaneous downloads, over every file and of one file. */
export const MAX_LANES = 6
export const MAX_FILE_LANES = 2

/** Requests in a row the host takes, and the time between the next ones. */
export const PACE_BURST = 3
export const PACE_MS = 4000

/** Times the first request of a file is tried while the host refuses. */
export const OPEN_ATTEMPTS = 4

/** Longest download (256 MiB): in practice, the rest of the file. */
export const MAX_RUN_BYTES = 256 * 1024 * 1024

/**
 * End of the file asked for along with its beginning: the index of a WebM
 * (and the length of an Ogg) is there, and a browser reads it before playing.
 */
export const TAIL_BYTES = 128 * 1024

/** A jump this close to what is arriving waits for it. */
export const NEAR_BYTES = 1024 * 1024

/** A file asks for more this long after its last read. */
export const HOT_MS = 60_000

/** A finished file nobody reads stays open this long. */
export const LINGER_MS = 5000

/** An unfinished file nobody reads is dropped after this. */
export const IDLE_MS = 10 * 60_000

/** Unfinished files kept at once. */
export const MAX_OPEN = 12

/** How much a refusal for asking too often counts as a failure. */
export const THROTTLED_WEIGHT = 0.2

/** Failed downloads in a row before the listeners are told. */
export const MAX_FAILURES = 3

/** Pause after a failed download, times the failures in a row. */
export const FAILURE_BACKOFF_MS = 1000

/** Most bytes handed to a listener at once. */
export const READ_BYTES = 256 * 1024

/** Disk the finished files may take unless `MEDIA_MUSIC_BUDGET_MB` says so. */
export const MUSIC_BUDGET_BYTES = 2048 * 1024 * 1024
