/**
 * Captures one 320x180 frame of the video for the hash worker.
 *
 * @module domains/search/components/scene-hash-lab/frame-capture
 */
import type { WorkerRequest } from './types'

/** Frame size of the indexer (`FRAME_W` x `FRAME_H`). */
export const FRAME_W = 320
export const FRAME_H = 180

/**
 * How frames reach the worker: `offscreen`/`bitmap-high` = browser-resized
 * 320x180 bitmap; `bitmap-native` = native-size bitmap resampled in the
 * worker; `main-canvas` = main-thread canvas readback.
 */
export type CaptureMode =
  | 'offscreen'
  | 'main-canvas'
  | 'bitmap-high'
  | 'bitmap-native'

/** Maps a `<select>` value to a mode (`auto` picks the default). */
export const parseMode = (value: string): CaptureMode =>
  value === 'main-canvas' ||
  value === 'bitmap-high' ||
  value === 'bitmap-native'
    ? value
    : defaultMode()

/** `offscreen` when the browser can build bitmaps off the video. */
export const defaultMode = (): CaptureMode =>
  typeof OffscreenCanvas !== 'undefined' &&
  typeof createImageBitmap === 'function'
    ? 'offscreen'
    : 'main-canvas'

/** A capture: the transferable request and its main-thread blocking cost. */
export interface Capture {
  request: WorkerRequest
  transfer: Transferable[]
  /** Main-thread ms spent producing the request (incl. awaited bitmap). */
  mainMs: number
}

/** Builds a capturer; rejects with `SecurityError` on a tainted video. */
export const createCapturer = (
  video: HTMLVideoElement,
  getMode: () => CaptureMode
) => {
  const canvas = document.createElement('canvas')
  canvas.width = FRAME_W
  canvas.height = FRAME_H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  let id = 0
  return async (): Promise<Capture> => {
    const mode = getMode()
    const start = performance.now()
    const base = { id: id++, width: FRAME_W, height: FRAME_H }
    if (mode === 'bitmap-native') {
      const bitmap = await createImageBitmap(video)
      return {
        request: { ...base, bitmap, native: true },
        transfer: [bitmap],
        mainMs: performance.now() - start,
      }
    }
    if (mode === 'offscreen' || mode === 'bitmap-high') {
      const bitmap = await createImageBitmap(video, {
        resizeWidth: FRAME_W,
        resizeHeight: FRAME_H,
        resizeQuality: 'high',
      })
      return {
        request: { ...base, bitmap },
        transfer: [bitmap],
        mainMs: performance.now() - start,
      }
    }
    if (!ctx) throw new Error('no 2d context')
    ctx.drawImage(video, 0, 0, FRAME_W, FRAME_H)
    const pixels = ctx.getImageData(0, 0, FRAME_W, FRAME_H).data.buffer
    return {
      request: { ...base, pixels },
      transfer: [pixels],
      mainMs: performance.now() - start,
    }
  }
}
