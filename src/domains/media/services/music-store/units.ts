/**
 * Which pieces of a file are here, being downloaded or missing.
 *
 * @module domains/media/services/music-store/units
 */
import { MAX_RUN_BYTES, UNIT_BYTES } from './limits'

const MISSING = 0
const CLAIMED = 1
const READY = 2

/** A stretch of bytes, `end` excluded. */
export interface ByteRun {
  start: number
  end: number
}

/** Tracks the pieces of a file of `total` bytes. */
export const createUnitMap = (total: number, isComplete = false) => {
  const count = Math.ceil(total / UNIT_BYTES)
  const units = new Uint8Array(count).fill(isComplete ? READY : MISSING)
  let missing = isComplete ? 0 : count
  const unitOf = (byte: number) => Math.floor(byte / UNIT_BYTES)
  const endOf = (unit: number) => Math.min(unit * UNIT_BYTES, total)

  return {
    isComplete: () => missing === 0,
    /** Start of the piece `byte` is in. */
    startOf: (byte: number) => unitOf(byte) * UNIT_BYTES,
    /** End of the bytes ready in a row from `byte`. */
    readyUntil(byte: number): number {
      let unit = unitOf(byte)
      while (unit < count && units[unit] === READY) unit++
      return Math.max(endOf(unit), byte)
    },
    /** Takes the first missing stretch from `from`, or from the beginning. */
    claim(from: number): ByteRun | undefined {
      let first = units.indexOf(MISSING, unitOf(from))
      if (first === -1) first = units.indexOf(MISSING)
      if (first === -1) return undefined
      const limit = Math.min(first + MAX_RUN_BYTES / UNIT_BYTES, count)
      let last = first
      while (last < limit && units[last] === MISSING) units[last++] = CLAIMED
      return { start: first * UNIT_BYTES, end: endOf(last) }
    },
    /** Gives back what a stopped download left undone. */
    release({ start, end }: ByteRun) {
      for (let unit = unitOf(start); unit * UNIT_BYTES < end; unit++)
        if (units[unit] === CLAIMED) units[unit] = MISSING
    },
    /** Marks the whole pieces inside `run` as here. */
    settle({ start, end }: ByteRun) {
      const last = end === total ? count : unitOf(end)
      for (let unit = Math.ceil(start / UNIT_BYTES); unit < last; unit++) {
        if (units[unit] !== READY) missing--
        units[unit] = READY
      }
    },
  }
}
