/**
 * How long people and rooms are waited for.
 *
 * @module domains/party/constants-presence
 */

/** Seconds without activity after which a room is closed. */
export const ROOM_IDLE_CLOSE_SECONDS = 300

/** Seconds between two writes of everyone with an open stream. */
export const PRESENCE_INTERVAL_SECONDS = 30

/** Seconds a stream counts without its page confirming it (every 4 minutes). */
export const PRESENCE_CONFIRM_SECONDS = 600

/** Seconds without an open stream or a heartbeat after which someone is taken out. */
export const MEMBER_GRACE_SECONDS = 120

/** The same for the host, who would lose the room. */
export const HOST_GRACE_SECONDS = 240

/** Seconds a seat is kept after the page said it was closing: a reload fits. */
export const AWAY_GRACE_SECONDS = 40

/** Seconds between idle-room sweeps. */
export const SWEEP_INTERVAL_SECONDS = 60

/** Sweep lock lifetime; shorter than the interval so a crashed holder never blocks the next sweep. */
export const SWEEP_LOCK_TTL_SECONDS = 55

/** Delay before the first sweep after the sweeper starts. */
export const SWEEP_START_DELAY_MS = 5_000

/** Seconds the others wait for whoever is still loading, from the first ready. */
export const READY_WAIT_SECONDS = 8

/** How long the answers about one start are kept. */
export const READY_TTL_SECONDS = 600
