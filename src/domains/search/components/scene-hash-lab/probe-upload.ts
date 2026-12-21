/**
 * Pure parts of the lab probe (S28 T41): which frames join it and the upload body.
 *
 * @module domains/search/components/scene-hash-lab/probe-upload
 */
import type { ProbeMeta } from './probe-schema'

export const PROBE_COUNT = 12
export const PROBE_GAP_MS = 2_000

/** Timing of one frame captured for the probe. */
export interface ProbeTiming {
  ptsMs: number
  currentTime: number
  mediaTime: number | null
}

/** Admits a frame at most every `gapMs` of media time, `count` times. */
export const createProbeGate = (count: number, gapMs: number) => {
  let left = 0
  let last = Number.NEGATIVE_INFINITY
  return {
    arm: () => {
      left = count
      last = Number.NEGATIVE_INFINITY
    },
    /** Whether the frame at `ptsMs` should be captured for the probe. */
    take: (ptsMs: number): boolean => {
      if (left <= 0 || ptsMs - last < gapMs) return false
      last = ptsMs
      left--
      return true
    },
    /** Gives a slot back (the frame failed to hash). */
    refund: () => void left++,
  }
}

/** Multipart body: `meta` JSON plus `frame0..N` PNGs. */
export const buildProbeForm = (
  meta: ProbeMeta,
  pngs: readonly Blob[]
): FormData => {
  const form = new FormData()
  form.set('meta', JSON.stringify(meta))
  pngs.forEach((b, i) => {
    form.set(`frame${i}`, b, `frame${i}.png`)
  })
  return form
}
