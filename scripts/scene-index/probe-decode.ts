/**
 * Decodes the ffmpeg frames around a probe timestamp (S28 T41): downloads
 * only the covering HLS segments and decodes every frame at 320x180 RGB24.
 *
 * @module scripts/scene-index/probe-decode
 */
import { FRAME_BYTES, FRAME_H, FRAME_W } from './config'
import { spawnFfmpeg } from './ffmpeg'
import { frames } from './frame-reader'
import { type ByteCounter, fetchBytes } from './hls'
import type { Playlist } from './playlist'
import { probeFps } from './probe'

export interface TimedFrame {
  /** Seconds on the playlist timeline (segment start + index / fps). */
  timeSec: number
  rgb: Uint8Array
}

/** Decodes frames from segment bytes (init first); stops at a full read. */
const decodeAll = async (parts: Uint8Array[]): Promise<Uint8Array[]> => {
  const proc = spawnFfmpeg([
    '-i',
    'pipe:0',
    '-an',
    '-sn',
    '-vf',
    `scale=${FRAME_W}:${FRAME_H}`,
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    '-fps_mode',
    'passthrough',
    'pipe:1',
  ])
  const feed = (async () => {
    for (const p of parts) await proc.write(p)
    proc.end()
  })()
  const out: Uint8Array[] = []
  for await (const f of frames(proc.stdout))
    if (f.length === FRAME_BYTES) out.push(f)
  await Promise.all([feed, proc.exited])
  return out
}

/** Frames of one segment, cached: probe frames 2 s apart share segments. */
export const createSegmentDecoder = (pl: Playlist, counter: ByteCounter) => {
  const starts: number[] = []
  let at = 0
  for (const s of pl.segments) {
    starts.push(at)
    at += s.dur
  }
  const cache = new Map<number, Promise<TimedFrame[]>>()
  let init: Promise<Uint8Array | null> | null = null
  let fps = 0

  const load = async (index: number): Promise<TimedFrame[]> => {
    init ??= pl.init ? fetchBytes(pl.init, counter) : Promise.resolve(null)
    const parts = [
      (await init) ?? new Uint8Array(0),
      await fetchBytes(pl.segments[index].url, counter),
    ]
    if (!fps)
      fps = await probeFps(Uint8Array.from([...parts[0], ...parts[1]])).catch(
        () => 0
      )
    const raw = await decodeAll(parts)
    const dt = fps > 0 ? 1 / fps : pl.segments[index].dur / (raw.length || 1)
    return raw.map((rgb, i) => ({ timeSec: starts[index] + i * dt, rgb }))
  }

  return {
    /** Frames with time within `halfMs` of `tMs`. */
    around: async (tMs: number, halfMs: number): Promise<TimedFrame[]> => {
      const lo = (tMs - halfMs) / 1000
      const hi = (tMs + halfMs) / 1000
      const out: TimedFrame[] = []
      for (const [i, s] of starts.entries()) {
        if (s + pl.segments[i].dur < lo || s > hi) continue
        if (!cache.has(i)) cache.set(i, load(i))
        out.push(
          ...(await (cache.get(i) as Promise<TimedFrame[]>)).filter(
            (f) => f.timeSec >= lo && f.timeSec <= hi
          )
        )
      }
      return out
    },
  }
}
