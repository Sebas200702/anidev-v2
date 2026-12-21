/**
 * Shared types of the scene-index pilot tooling.
 *
 * @module scripts/scene-index/types
 */
import type { SegmentType, SkipInterval } from './segment-skip'
import type { SegmentTag } from './segment-tags'

/** One anime of the pilot with the episodes the pilot touches. */
export interface PilotAnime {
  malId: number
  title: string
  members: number
  episodes: number[]
}

/** A positive query slot: a screenshot at `tFrac` of the episode duration. */
export interface PositiveSlot {
  malId: number
  episode: number
  tFrac: number
}

/** An indexed anime a hard negative is tied to (sequel, prequel, side story...). */
export interface RelatedLink {
  malId: number
  relationType: string
}

/** Negatives: frames of one episode of an anime that is NOT indexed. */
export interface NegativeEntry {
  malId: number
  title: string
  episode: number
  tFracs: number[]
  /** Hard negative: shares a franchise with these indexed anime. */
  hard?: boolean
  relatedTo?: RelatedLink[]
}

/** Deterministic pilot selection written by `pick.ts`. */
export interface Manifest {
  createdAt: string
  seed: number
  params: Record<string, number>
  full: PilotAnime[]
  distractors: PilotAnime[]
  positives: PositiveSlot[]
  negatives: NegativeEntry[]
}

/** A playable video: absolute URL plus what we know about it. */
export interface PlayableSource {
  provider: string
  url: string
  format: string
  hardsub: boolean
  /** Height of the picked HLS variant; `null` for mp4 or a bare playlist. */
  height: number | null
  /** Declared bitrate of the picked variant (bit/s); used to pick the cheapest. */
  bandwidth: number
}

/** Per-episode result written next to the binary frame file. */
export interface EpisodeSidecar {
  malId: number
  episode: number
  kind: 'full' | 'distractor'
  provider: string
  hardsub: boolean
  variantHeight: number | null
  fps: number
  durationSec: number
  framesDecoded: number
  framesKept: number
  bytes: number
  wallMs: number
  recordBytes: number
  /** Seconds of the episode covered by the index (a window, not all of it). */
  windowStartSec: number
  windowSec: number
  /** Bytes downloaded through the app proxy for this episode. */
  networkBytes: number
  /** Tagged op/ed intervals (frames inside are tagged `op`/`ed` by the loader). */
  tags?: SegmentTag[]
  /** What the AniSkip op/ed handling did (S22); absent when it was off. */
  skip?: SkipReport
}

/** Per-episode record of the op/ed skip (S22). */
export interface SkipReport {
  intervals: SkipInterval[]
  decisions: {
    type: SegmentType
    startSec: number
    endSec: number
    action: 'skip' | 'index' | 'plain'
    theme?: string
  }[]
  segmentsTotal: number
  segmentsSkipped: number
  secondsSkipped: number
  /** Bytes of the probe segments (the overhead of the content check). */
  probeBytes: number
  /** Estimate: skipped seconds times the average byte rate of kept ones. */
  bytesSavedEst: number
}

/** Ground truth of one saved query frame. */
export interface QueryTruth {
  id: string
  kind: 'positive' | 'negative'
  /** `null` for negatives: the anime is not in the index. */
  truth: { malId: number; episode: number; t: number } | null
  source: { malId: number; episode: number; provider: string; role: string }
  height: number | null
  file: string
  /** Degraded query variant name; absent on the original frame. */
  variant?: string
  /** Negatives only: the hard-negative link to the index. */
  negative?: { hard: boolean; relatedTo: number[] }
}
