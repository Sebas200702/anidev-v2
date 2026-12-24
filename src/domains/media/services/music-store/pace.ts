/**
 * How often the host may be asked for something.
 *
 * @module domains/media/services/music-store/pace
 * @remarks
 * The host counts requests, not bytes: after a few in a row it answers `503`
 * to all but one every few seconds. Waiting for the turn costs less than
 * being refused and asking again.
 */
import { PACE_BURST, PACE_MS } from './limits'

/** Creates the turn keeper. */
export const createPace = (now: () => number = Date.now) => {
  let turns = PACE_BURST
  let countedAt = now()
  const refill = () => {
    const time = now()
    turns = Math.min(turns + (time - countedAt) / PACE_MS, PACE_BURST)
    countedAt = time
  }
  return {
    /** Milliseconds until the next turn; `0` when there is one. */
    waitMs(): number {
      refill()
      return turns >= 1 ? 0 : Math.ceil((1 - turns) * PACE_MS)
    },
    /** Uses a turn, there or not. */
    take() {
      refill()
      turns = Math.max(turns - 1, -PACE_BURST)
    },
    /** The host refused: whatever was left is gone. */
    refused() {
      refill()
      turns = Math.min(turns, 0)
    },
  }
}
