/**
 * Window and query planning of one episode (bandwidth-limited pilot).
 *
 * @module scripts/scene-index/window
 */
import { SEED } from './config'
import { rng } from './rng'
import type { PositiveSlot } from './types'

/** Seeded window start: after the opening, before the closing credits. */
export const windowStart = (
  malId: number,
  ep: number,
  durationSec: number,
  windowSec: number
): number => {
  const lo = Math.min(120, durationSec * 0.1)
  const hi = Math.max(lo, durationSec - windowSec - 150)
  return lo + rng(SEED, `win:${malId}:${ep}`)() * (hi - lo)
}

export interface PlannedPositive {
  id: string
  /** Frame number (decode order, from the first window frame). */
  frame: number
  t: number
  secondary: boolean
}

/**
 * Maps slots (tFrac of the window) to frames. Odd slots use the secondary
 * provider when there is one (a different encode, fetched as one segment).
 */
export const planPositives = (
  slots: { slot: PositiveSlot; n: number }[],
  firstStart: number,
  spanSec: number,
  fps: number,
  hasSecondary: boolean
): PlannedPositive[] =>
  slots.map(({ slot, n }) => {
    const frame = Math.max(
      0,
      Math.min(
        Math.round(slot.tFrac * spanSec * fps),
        Math.floor(spanSec * fps) - 2
      )
    )
    return {
      id: `${slot.malId}-${slot.episode}-${n}`,
      frame,
      t: Math.round((firstStart + frame / fps) * 1000) / 1000,
      secondary: hasSecondary && n % 2 === 1,
    }
  })
