/**
 * Aggregates the live measurements of the scene-hash lab.
 *
 * @module domains/search/components/scene-hash-lab/lab-summary
 */
import {
  histogram,
  percentile,
  percentWithin,
  projectEpisodeBytes,
} from './lab-stats'
import { matchSample } from './match-frames'
import type { WorkerResponse } from '@lib/scene-capture'
import type { IndexedFrame, SampleMatch } from './types'

/** Binary upload per frame: 8 B pHash + 8 B dHash + 4 B time. */
const BINARY_FRAME_BYTES = 20

/** Raw measurements, appended while the episode plays. */
export interface LabState {
  matches: SampleMatch[]
  hashMs: number[]
  workerTotalMs: number[]
  mainMs: number[]
  jsonBytes: number
  sampled: number
  dropped: number
  errors: number
  tainted: boolean
}

/** Empty state. */
export const newLabState = (): LabState => ({
  matches: [],
  hashMs: [],
  workerTotalMs: [],
  mainMs: [],
  jsonBytes: 0,
  sampled: 0,
  dropped: 0,
  errors: 0,
  tainted: false,
})

const pair = (xs: number[]) => ({
  p50: +percentile(xs, 50).toFixed(2),
  p95: +percentile(xs, 95).toFixed(2),
})

/** Everything the page shows and the "copy results" button exports. */
export const summarize = (state: LabState, maxDistance: number) => {
  const withMatch = state.matches.filter((m) => m.minCombined !== null)
  const col = (pick: (m: SampleMatch) => number | null) =>
    withMatch.map(pick).filter((v): v is number => v !== null)
  const p = col((m) => m.minP)
  const d = col((m) => m.minD)
  const combined = col((m) => m.minCombined)
  const frames = state.hashMs.length
  const jsonPerFrame = frames ? state.jsonBytes / frames : 0
  return {
    sampled: state.sampled,
    hashed: frames,
    withinIndexWindow: withMatch.length,
    dropped: state.dropped,
    errors: state.errors,
    tainted: state.tainted,
    maxDistance,
    histogramBinWidth: 2,
    histP: histogram(p, 2, 17),
    histD: histogram(d, 2, 17),
    pctPWithin: +percentWithin(p, maxDistance).toFixed(1),
    pctDWithin: +percentWithin(d, maxDistance).toFixed(1),
    pctCombinedWithin: +percentWithin(combined, maxDistance).toFixed(1),
    meanP: p.length ? +(p.reduce((a, b) => a + b, 0) / p.length).toFixed(2) : 0,
    meanD: d.length ? +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(2) : 0,
    workerHashMs: pair(state.hashMs),
    workerTotalMs: pair(state.workerTotalMs),
    mainThreadMs: pair(state.mainMs),
    bytesPerFrameBinary: BINARY_FRAME_BYTES,
    bytesPerFrameJson: +jsonPerFrame.toFixed(1),
    episode24minBinaryBytes: projectEpisodeBytes(BINARY_FRAME_BYTES),
    episode24minJsonBytes: projectEpisodeBytes(jsonPerFrame),
  }
}

/** Shape returned by {@link summarize}. */
export type LabSummary = ReturnType<typeof summarize>

/** Records one hashed frame: timings, upload size and its match to the index. */
export const recordSample = (
  state: LabState,
  ptsMs: number,
  r: WorkerResponse & { ok: true },
  indexed: IndexedFrame[]
) => {
  state.hashMs.push(r.hashMs)
  state.workerTotalMs.push(r.totalMs)
  state.jsonBytes += JSON.stringify([ptsMs, r.phash, r.dhash]).length + 1
  state.matches.push(
    matchSample(ptsMs, BigInt(`0x${r.phash}`), BigInt(`0x${r.dhash}`), indexed)
  )
}
