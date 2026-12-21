/**
 * Op/ed state of one episode pass (S22): intervals, decisions, segment plan,
 * the frame filter and the theme registration.
 *
 * @module scripts/scene-index/skip-state
 */
import { ANISKIP } from './config'
import type { FrameRecord, FrameSink } from './frame-store'
import { decideIntervals, registerNewThemes } from './index-oped'
import type { FrameHash } from './oped-theme'
import type { Playlist } from './playlist'
import {
  type IntervalDecision,
  planSegments,
  type SegmentPlan,
  type SkipInterval,
  type TimedSegment,
  timeline,
} from './segment-skip'
import { isDropped, tagsOf } from './segment-tags'
import { fetchSkipIntervals } from './skip-times'

/** Everything the episode pass needs from the op/ed handling. */
export interface SkipState {
  intervals: SkipInterval[]
  decisions: IntervalDecision[]
  segs: TimedSegment[]
  plan: SegmentPlan
  /** Drops frames of skipped intervals, forwards the rest to `inner`. */
  sink: (inner: FrameSink) => FrameSink
  /** Registers the new themes; call after the pass succeeded. */
  finish: () => Promise<ReturnType<typeof tagsOf>>
  probeBytes: () => number
}

/**
 * Fetches the intervals, probes them and plans the segments. Without a
 * whole-HLS-episode window, with `--no-aniskip` or without AniSkip data the
 * plan is one pass over everything (today's behavior).
 */
export const prepareSkip = async (o: {
  malId: number
  ep: number
  win: { pl: Playlist; firstStart: number } | null
  /** The pass indexes the whole episode and cuts no in-pass positives. */
  whole: boolean
  total: number
  fps: number
  hw: boolean
  url: string
}): Promise<SkipState> => {
  const { malId, ep, win } = o
  const segs = win
    ? timeline(
        win.pl.segments.map((s) => s.dur),
        win.firstStart
      )
    : []
  const probeCounter = { bytes: 0 }
  const intervals =
    ANISKIP && win && o.whole
      ? await fetchSkipIntervals(malId, ep, o.total)
      : []
  const decisions =
    win && intervals.length > 0
      ? await decideIntervals(
          {
            malId,
            ep,
            pl: win.pl,
            segs,
            intervals,
            fps: o.fps,
            hw: o.hw,
            url: o.url,
          },
          probeCounter
        )
      : []
  const plan = planSegments(segs, decisions)
  const indexed = decisions.filter((d) => d.action === 'index')
  const collected = new Map<IntervalDecision, FrameHash[]>(
    indexed.map((d) => [d, []])
  )
  return {
    intervals,
    decisions,
    segs,
    plan,
    sink: (inner) => ({
      add: (r: FrameRecord) => {
        if (isDropped(plan.drop, r.ptsMs)) return
        inner.add(r)
        for (const d of indexed)
          if (
            r.ptsMs >= d.interval.startSec * 1000 &&
            r.ptsMs <= d.interval.endSec * 1000
          )
            collected.get(d)?.push({ phash: r.phash, dhash: r.dhash })
      },
    }),
    finish: async () => {
      await registerNewThemes(
        malId,
        ep,
        decisions,
        (d) => collected.get(d) ?? []
      )
      return tagsOf(decisions)
    },
    probeBytes: () => probeCounter.bytes,
  }
}
