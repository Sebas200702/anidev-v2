/**
 * Web Worker: reads a frame back (OffscreenCanvas when given a bitmap) and
 * hashes it with the browser core.
 *
 * @module domains/search/components/scene-hash-lab/hash-worker
 */
import { computeBrowserHashes, resampleRgbaArea } from '@lib/image-hash/browser'
import type { WorkerRequest, WorkerResponse } from './types'

const post = (message: WorkerResponse) =>
  (self as unknown as { postMessage(m: WorkerResponse): void }).postMessage(
    message
  )

const hex = (v: bigint) => v.toString(16).padStart(16, '0')

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, width, height, bitmap, pixels, native } = event.data
  const start = performance.now()
  try {
    let data: Uint8ClampedArray
    if (bitmap && native) {
      const { width: sw, height: sh } = bitmap
      const ctx = new OffscreenCanvas(sw, sh).getContext('2d')
      if (!ctx) throw new Error('no 2d context')
      ctx.drawImage(bitmap, 0, 0)
      bitmap.close()
      const src = ctx.getImageData(0, 0, sw, sh).data
      data = resampleRgbaArea(src, sw, sh, width, height)
    } else if (bitmap) {
      const ctx = new OffscreenCanvas(width, height).getContext('2d')
      if (!ctx) throw new Error('no 2d context')
      ctx.drawImage(bitmap, 0, 0, width, height)
      bitmap.close()
      data = ctx.getImageData(0, 0, width, height).data
    } else if (pixels) {
      data = new Uint8ClampedArray(pixels)
    } else {
      throw new Error('empty request')
    }
    const hashStart = performance.now()
    const { phash, dhash } = computeBrowserHashes({ data, width, height })
    const end = performance.now()
    post({
      id,
      ok: true,
      phash: hex(phash),
      dhash: hex(dhash),
      hashMs: end - hashStart,
      totalMs: end - start,
    })
  } catch (error) {
    post({
      id,
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    })
  }
}
