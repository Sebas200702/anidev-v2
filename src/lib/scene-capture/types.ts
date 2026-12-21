/**
 * Worker message types shared by the lab and the crowd contributor.
 *
 * @module lib/scene-capture/types
 */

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
      /** Flat frame (S15 rule): the contributor skips it. */
      lowInfo: boolean
      /** Hash maths only. */
      hashMs: number
      /** Draw + readback + hash inside the worker. */
      totalMs: number
      /** PNG of the hashed 320x180 frame, when requested. */
      png?: Blob
    }
  | { id: number; ok: false; message: string }
