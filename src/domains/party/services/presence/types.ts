/**
 * Types of the presence service.
 *
 * @module domains/party/services/presence/types
 */

/** A person in a room. */
export interface Seat {
  roomId: number
  userId: string
}

export interface OpenStream extends Seat {
  close: () => void
  /** When the page last said it was there (epoch milliseconds). */
  confirmedAt: number
  /** The page said it was closing. */
  isMuted: boolean
}
