/**
 * Shared types of the dev-only scene-hash lab (S28 phase 1).
 *
 * @module domains/search/components/scene-hash-lab/types
 */
import type { IndexedAnimeEntry } from '@search/repositories/scene-frame'

/** Frame the main thread sends to the hash worker. */
export interface WorkerRequest {
  id: number
  width: number
  height: number
  /** OffscreenCanvas path: a 320x180 bitmap of the video frame. */
  bitmap?: ImageBitmap
  /** `bitmap` holds the native-size frame: the worker resamples in JS. */
  native?: boolean
  /** Main-thread canvas path: RGBA bytes read back on the main thread. */
  pixels?: ArrayBuffer
  /** Also return the exact RGBA the worker hashes, as a PNG (probe upload). */
  png?: boolean
}

/** Worker answer: hashes as unsigned 16-digit hex plus its own timings. */
export type WorkerResponse =
  | {
      id: number
      ok: true
      phash: string
      dhash: string
      /** Hash maths only. */
      hashMs: number
      /** Draw + readback + hash inside the worker. */
      totalMs: number
      /** PNG of the hashed 320x180 frame, when requested. */
      png?: Blob
    }
  | { id: number; ok: false; message: string }

/** One indexed frame with parsed hashes. */
export interface IndexedFrame {
  ptsMs: number
  phash: bigint
  dhash: bigint
}

/** Best distances of one sampled frame within the time window. */
export interface SampleMatch {
  ptsMs: number
  /** `null` when no indexed frame lies within the window. */
  minP: number | null
  minD: number | null
  minCombined: number | null
}

/** Props of the lab component. */
export interface SceneHashLabProps {
  entries: IndexedAnimeEntry[]
  malId: number
  episode: number
  maxDistance: number
}
