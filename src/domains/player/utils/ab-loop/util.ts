/**
 * Pure rules of the A-B loop.
 *
 * @module domains/player/utils/ab-loop/util
 * @remarks
 * Three clicks on the same control: the first marks A, the second marks B and
 * starts the loop, the third clears it. `Alt+[` and `Alt+]` set one marker
 * directly. The loop is cleared when the track changes.
 */
import { AB_LOOP_MIN_SECONDS } from './constants'
import type { AbLoop } from './types'

/** Whether both markers exist and the loop runs. */
export const isLoopActive = (loop: AbLoop): boolean =>
  loop.a !== undefined && loop.b !== undefined

/** Next state of the 3-click control at `position`. */
export const markLoopPoint = (loop: AbLoop, position: number): AbLoop => {
  if (isLoopActive(loop)) return {}
  if (loop.a === undefined) return { a: position }
  return position - loop.a >= AB_LOOP_MIN_SECONDS
    ? { a: loop.a, b: position }
    : { a: position }
}

/** Sets one marker directly (keyboard); an invalid pair drops the other one. */
export const setLoopPoint = (
  loop: AbLoop,
  point: 'a' | 'b',
  position: number
): AbLoop => {
  if (point === 'a') {
    const keepsB =
      loop.b !== undefined && loop.b - position >= AB_LOOP_MIN_SECONDS
    return keepsB ? { a: position, b: loop.b } : { a: position }
  }
  if (loop.a === undefined || position - loop.a < AB_LOOP_MIN_SECONDS)
    return loop
  return { a: loop.a, b: position }
}

/** Where to jump back to, once the playhead reaches B. */
export const getLoopJump = (
  loop: AbLoop,
  position: number
): number | undefined =>
  loop.a !== undefined && loop.b !== undefined && position >= loop.b
    ? loop.a
    : undefined

/** Milliseconds until the playhead reaches B, at `rate`; `undefined` if no loop. */
export const getLoopDelayMs = (
  loop: AbLoop,
  position: number,
  rate: number
): number | undefined =>
  loop.b === undefined || loop.a === undefined || rate <= 0
    ? undefined
    : Math.max(0, ((loop.b - position) / rate) * 1000)
