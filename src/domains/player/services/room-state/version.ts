/**
 * Which cut of an episode a room watches.
 *
 * @module domains/player/services/room-state/version
 * @remarks
 * Servers and dubs of one episode may be cut differently, so the same second
 * is another scene. Measured on real episodes, sources that last the same are
 * the same cut; the ones that do not drift by several seconds, some only from
 * the middle on.
 */

/** The version everybody in the room has to match. */
export interface RoomVersion {
  /** Queue entry it belongs to. */
  uid: string
  /** Language option of who set it, e.g. `sub:en`. */
  key: string
  seconds: number
}

/** Copies of the same cut differ by a fade or a black frame, about a second. */
const SAME_CUT_SECONDS = 2

export const isSameCut = (a: number, b: number): boolean =>
  Math.abs(a - b) <= SAME_CUT_SECONDS
