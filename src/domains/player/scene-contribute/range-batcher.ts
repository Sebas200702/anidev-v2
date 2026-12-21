/**
 * Groups hashed frames of one contiguous played range into batches.
 *
 * @module domains/player/scene-contribute/range-batcher
 * @remarks
 * A batch is cut after `maxSpanMs` of media, on `flush()` (pause, seek, end,
 * wanted-range change, pagehide) and when a frame is not a forward step of
 * the previous one (a jump of more than `maxGapMs` or backwards).
 */
import type { SceneBatch, SceneFrameHash } from './types'

/** Media span of a batch before it is cut. */
export const MAX_SPAN_MS = 60_000
/** Largest forward step still counted as the same contiguous range. */
export const MAX_GAP_MS = 5_000

/** Batcher options. */
export interface RangeBatcherOptions {
  onBatch: (batch: SceneBatch) => void
  maxSpanMs?: number
  maxGapMs?: number
}

/** Batcher handle. */
export interface RangeBatcher {
  add: (frame: SceneFrameHash) => void
  flush: () => void
}

/** Creates a batcher that reports finished ranges through `onBatch`. */
export const createRangeBatcher = ({
  onBatch,
  maxSpanMs = MAX_SPAN_MS,
  maxGapMs = MAX_GAP_MS,
}: RangeBatcherOptions): RangeBatcher => {
  let frames: SceneFrameHash[] = []
  const flush = () => {
    if (frames.length === 0) return
    const done = frames
    frames = []
    onBatch({
      startMs: done[0].t,
      endMs: done[done.length - 1].t,
      frames: done,
    })
  }
  return {
    flush,
    add(frame) {
      const last = frames[frames.length - 1]
      if (last && (frame.t <= last.t || frame.t - last.t > maxGapMs)) flush()
      frames.push(frame)
      if (frame.t - frames[0].t >= maxSpanMs) flush()
    },
  }
}
