/**
 * Keyframe-only fingerprinting: real pts from ffmpeg's `showinfo`.
 *
 * @module scripts/scene-index/throughput-keyframes
 */
import { colorLayout, frameHashes } from '@lib/scene-fingerprint'
import { DEDUP_SECONDS, DEDUP_WINDOW, FRAME_H, FRAME_W } from './config'
import { frames } from './frame-reader'
import type { FrameWriter } from './frame-store'
import type { Proc } from './proc'

/** Seconds of every `showinfo` line, in frame order. */
export const parsePts = (stderr: string): number[] =>
  [...stderr.matchAll(/pts_time:(-?[\d.]+)/g)].map((m) => Number(m[1]))

/**
 * Fingerprints keyframes: pts are only known once ffmpeg exits, so the
 * descriptors are buffered and the trace.moe dedup runs afterwards.
 */
export const fingerprintKeyframes = async (
  proc: Proc,
  firstStart: number,
  writer: FrameWriter
): Promise<number> => {
  const rows: { cl: number[]; phash: bigint; dhash: bigint }[] = []
  for await (const data of frames(proc.stdout)) {
    const h = await frameHashes(data, FRAME_W, FRAME_H)
    rows.push({ cl: colorLayout(data, FRAME_W, FRAME_H), ...h })
  }
  const pts = parsePts(await proc.stderr)
  if (pts.length !== rows.length)
    throw new Error(`pts/frame mismatch: ${pts.length} vs ${rows.length}`)
  const recent: { key: string; ptsMs: number }[] = []
  for (const [i, r] of rows.entries()) {
    const ptsMs = Math.round((firstStart + pts[i] - pts[0]) * 1000)
    const key = r.cl.join(',')
    if (
      recent.some(
        (x) => x.key === key && ptsMs - x.ptsMs <= DEDUP_SECONDS * 1000
      )
    )
      continue
    recent.push({ key, ptsMs })
    if (recent.length > DEDUP_WINDOW) recent.shift()
    writer.add({ ptsMs, ...r })
  }
  return rows.length
}
