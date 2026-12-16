/**
 * Fingerprints a raw frame stream: Color Layout, trace.moe dedup, pHash/dHash.
 *
 * @module scripts/scene-index/fingerprint-frames
 */
import { colorLayout, frameHashes } from '@lib/scene-fingerprint'
import { DEDUP_SECONDS, DEDUP_WINDOW, FRAME_H, FRAME_W } from './config'
import { frames } from './frame-reader'
import type { FrameWriter } from './frame-store'

const BATCH = 64

/**
 * Consumes `stream`, adds kept frames to `writer`, returns frames decoded.
 * A frame is dropped when its Color Layout equals one of the last 50 kept
 * within 2 s.
 */
export const fingerprintFrames = async (
  stream: ReadableStream<Uint8Array>,
  firstStart: number,
  fps: number,
  writer: FrameWriter
): Promise<number> => {
  const recent: { key: string; ptsMs: number }[] = []
  let decoded = 0
  let batch: { ptsMs: number; cl: number[]; data: Uint8Array }[] = []
  const flush = async () => {
    const h = await Promise.all(
      batch.map((f) => frameHashes(f.data, FRAME_W, FRAME_H))
    )
    for (const [i, f] of batch.entries())
      writer.add({ ptsMs: f.ptsMs, cl: f.cl, ...h[i] })
    batch = []
  }
  for await (const data of frames(stream)) {
    const ptsMs = Math.round((firstStart + decoded / fps) * 1000)
    decoded++
    const cl = colorLayout(data, FRAME_W, FRAME_H)
    const key = cl.join(',')
    if (
      recent.some(
        (r) => r.key === key && ptsMs - r.ptsMs <= DEDUP_SECONDS * 1000
      )
    )
      continue
    recent.push({ key, ptsMs })
    if (recent.length > DEDUP_WINDOW) recent.shift()
    batch.push({ ptsMs, cl, data })
    if (batch.length >= BATCH) await flush()
  }
  await flush()
  return decoded
}
