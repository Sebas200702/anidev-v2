/**
 * Sync quality of full-song lyrics against a shorter audio cut.
 *
 * @module domains/player/utils/lyric-timing/sync
 * @remarks
 * Lyric timestamps come from the full song while TV-size cuts skip sections,
 * so the highlight drifts. No alignment exists for raw lyrics; this detects
 * the mismatch and offers a linear fit as a rough, optional approximation.
 */
import type { LyricLine } from './types'

/** Audio shorter than the last timestamp by more than this share drifts. */
export const DRIFT_RATIO = 0.15

/** `partial`: lyrics cover more than the audio; `unknown`: cannot tell. */
export type SyncQuality = 'full' | 'partial' | 'unknown'

const getLastMs = (lines: LyricLine[]): number =>
  lines.reduce((last, line) => Math.max(last, line.timeMs ?? 0), 0)

/**
 * @param lines - Raw timed lines
 * @param durationSec - Duration of the audio actually playing
 */
export const getSyncQuality = (
  lines: LyricLine[],
  durationSec: number
): SyncQuality => {
  const lastMs = getLastMs(lines)
  if (!Number.isFinite(durationSec) || durationSec <= 0 || lastMs <= 0)
    return 'unknown'
  return durationSec * 1000 < lastMs * (1 - DRIFT_RATIO) ? 'partial' : 'full'
}

/**
 * Scales every timestamp by `cutDuration / lastTimestamp` so the last line
 * lands at the end of the cut. Returns `lines` itself when it cannot fit.
 */
export const fitLinesToDuration = (
  lines: LyricLine[],
  durationSec: number
): LyricLine[] => {
  const lastMs = getLastMs(lines)
  if (!Number.isFinite(durationSec) || durationSec <= 0 || lastMs <= 0)
    return lines
  const factor = (durationSec * 1000) / lastMs
  return lines.map((line) =>
    line.timeMs === undefined
      ? line
      : { ...line, timeMs: Math.round(line.timeMs * factor) }
  )
}
