/**
 * Frame filter and sidecar tags of the op/ed handling (S22).
 *
 * @module scripts/scene-index/segment-tags
 */
import type {
  IntervalDecision,
  SegmentType,
  SkipInterval,
} from './segment-skip'

/** True when a frame at `ptsMs` lies inside one of the skipped intervals. */
export const isDropped = (
  drop: readonly SkipInterval[],
  ptsMs: number
): boolean =>
  drop.some((d) => ptsMs >= d.startSec * 1000 && ptsMs <= d.endSec * 1000)

/** A tagged interval as written to the sidecar. */
export interface SegmentTag extends SkipInterval {
  theme: string
}

/** Tags of the intervals indexed as a theme (`index` decisions). */
export const tagsOf = (decisions: readonly IntervalDecision[]): SegmentTag[] =>
  decisions.flatMap((d) =>
    d.action === 'index' && d.range && d.theme
      ? [{ ...d.interval, theme: d.theme }]
      : []
  )

/** `op`/`ed` tag of a frame, from the sidecar tags (`null` outside them). */
export const segmentOf = (
  tags: readonly SkipInterval[] | undefined,
  ptsMs: number
): SegmentType | null =>
  tags?.find((t) => ptsMs >= t.startSec * 1000 && ptsMs <= t.endSec * 1000)
    ?.type ?? null
