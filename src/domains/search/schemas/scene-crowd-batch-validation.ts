/**
 * Semantic checks of a contribution batch beyond its field formats (S29).
 *
 * @module domains/search/schemas/scene-crowd-batch-validation
 */
import {
  MAX_BATCH_FRAMES,
  MAX_BATCH_SPAN_MS,
  MAX_FRAMES_PER_SECOND,
} from './scene-crowd-limits'
import type { CrowdFrame } from '@search/services/scene-crowd'

/**
 * Finds the first rule a batch breaks.
 *
 * @remarks
 * Rules: `endMs > startMs`, span <= 300 000 ms, 1..1 000 frames, every `t`
 * inside `[startMs, endMs]` and strictly ascending, and density <= 3.2 frames
 * per second of span (`floor(3.2 * span / 1000) + 1` frames: both ends count).
 *
 * @returns A message, or `null` when the batch is valid
 */
export const batchFramesIssue = (batch: {
  startMs: number
  endMs: number
  frames: CrowdFrame[]
}): string | null => {
  const { startMs, endMs, frames } = batch
  const span = endMs - startMs
  if (span <= 0) return 'endMs must be greater than startMs'
  if (span > MAX_BATCH_SPAN_MS) return 'Range longer than 300000 ms'
  if (frames.length < 1 || frames.length > MAX_BATCH_FRAMES) {
    return 'Frame count out of bounds'
  }
  const allowed = Math.floor((MAX_FRAMES_PER_SECOND * span) / 1000) + 1
  if (frames.length > allowed) return 'Frame density above 3.2 frames/s'
  let previous = -1
  for (const { t } of frames) {
    if (t < startMs || t > endMs) return 'Frame time outside the range'
    if (t <= previous) return 'Frame times must be strictly ascending'
    previous = t
  }
  return null
}
