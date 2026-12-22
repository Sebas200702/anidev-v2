/**
 * How to bring this device back to where the room is.
 *
 * @module domains/party/session/plan-sync
 * @remarks
 * Small gaps close by playing 3 % faster or slower, which nobody hears; a jump
 * is for gaps that would take too long that way.
 */
/** Gap that is worth a jump. */
export const SEEK_GAP_SECONDS = 0.5
/** Gap nobody notices. */
const TOLERANCE_SECONDS = 0.06
/** Once correcting, keep going until this close. */
const SETTLED_SECONDS = 0.02
const NUDGE = 0.03

export type SyncStep =
  | { type: 'none' }
  | { type: 'seek' }
  | { type: 'nudge'; rate: number }

export interface SyncInput {
  /** Seconds the room is ahead of this device (negative: behind). */
  gap: number
  /** Speed of the room. */
  rate: number
  /** A nudge is running. */
  isNudging: boolean
  /** The engine can play slightly faster or slower. */
  canNudge: boolean
}

export const planSync = ({
  gap,
  rate,
  isNudging,
  canNudge,
}: SyncInput): SyncStep => {
  const size = Math.abs(gap)
  if (size > SEEK_GAP_SECONDS * (canNudge ? 1 : 2)) return { type: 'seek' }
  if (!canNudge) return { type: 'none' }
  if (size <= (isNudging ? SETTLED_SECONDS : TOLERANCE_SECONDS))
    return { type: 'none' }
  return { type: 'nudge', rate: rate * (1 + Math.sign(gap) * NUDGE) }
}
