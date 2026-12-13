/**
 * Playback clock of the karaoke view: anchored, capped and monotonic.
 *
 * @module domains/player/utils/lyric-timing/clock
 * @remarks
 * `timeupdate` re-anchors the position every ~250 ms. Extrapolating from the
 * anchor makes the clock step back or forward at each re-anchor (visible as a
 * line flip back and forth or a stalling fill), and a stale anchor (resume
 * after a long pause, before the first `timeupdate`) throws it far ahead. The
 * clock below caps the extrapolation, absorbs small re-anchors by slewing,
 * and only snaps on a real seek.
 */
import {
  CLOCK_MAX_GAP_MS,
  CLOCK_SLEW,
  CLOCK_SNAP_MS,
  LYRIC_LOOKAHEAD_MS,
  MAX_EXTRAPOLATE_MS,
} from './constants'

/** What the store knows about playback, as the clock needs it. */
export interface ClockAnchor {
  /** Seconds, at `wallClock`. */
  position: number
  /** Epoch ms of the anchor. */
  wallClock: number
  rate: number
  isPlaying: boolean
}

/** Position in ms at epoch `now`, extrapolating at most {@link MAX_EXTRAPOLATE_MS}. */
export const getAnchoredMs = (anchor: ClockAnchor, now: number): number => {
  const base = anchor.position * 1000
  if (!anchor.isPlaying) return base
  const elapsed = Math.min(
    Math.max(now - anchor.wallClock, 0),
    MAX_EXTRAPOLATE_MS
  )
  return base + elapsed * anchor.rate
}

/** Stateful reader; every frame calls `read` with the raw anchored time. */
export interface LyricClock {
  /**
   * @param rawMs - Anchored position in ms
   * @param nowMs - Monotonic time (`performance.now()`)
   * @returns Smoothed position in ms, lookahead included
   */
  read(rawMs: number, nowMs: number, isPlaying: boolean, rate: number): number
}

/** Creates a clock that never goes back while playing unless it seeks. */
export const createLyricClock = (): LyricClock => {
  let value = 0
  let lastNow = 0
  let isPrimed = false
  return {
    read(rawMs, nowMs, isPlaying, rate) {
      const dt = nowMs - lastNow
      const isSeek = Math.abs(rawMs - value) > CLOCK_SNAP_MS
      if (
        !isPlaying ||
        !isPrimed ||
        dt < 0 ||
        dt > CLOCK_MAX_GAP_MS ||
        isSeek
      ) {
        value = rawMs
        isPrimed = isPlaying
      } else if (dt > 0) {
        const predicted = value + dt * rate
        const limit = dt * CLOCK_SLEW
        value = predicted + Math.max(-limit, Math.min(limit, rawMs - predicted))
      }
      lastNow = nowMs
      return value + LYRIC_LOOKAHEAD_MS
    },
  }
}
