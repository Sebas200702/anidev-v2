/**
 * One ffmpeg pass over a playlist (or a URL) into a frame sink.
 *
 * @module scripts/scene-index/index-run
 */
import { spawnFfmpeg } from './ffmpeg'
import type { FrameSink } from './frame-store'
import { type ByteCounter, hlsBytes } from './hls'
import type { Playlist } from './playlist'
import { decodeSetup } from './throughput-decode'

export interface RunOptions {
  /** HLS pass: the (sub-)playlist piped to ffmpeg; `null` reads `url`. */
  pl: Playlist | null
  url: string
  hw: boolean
  /** Frames cut as query positives in the same pass (non-alt decode only). */
  frameSet: number[]
  tmp: string
  seek?: { start: number; len: number }
  /** `url` is an HLS playlist (encrypted, so not piped): adds HLS input flags. */
  hls?: boolean
  /** Bytes already fetched at the start of `pl` (init + first segment). */
  head: Uint8Array[]
  counter: ByteCounter
  firstStart: number
  fps: number
  sink: FrameSink
}

/** Decodes and fingerprints one pass; returns the frames decoded. */
export const decodeRun = async (o: RunOptions): Promise<number> => {
  const dec = decodeSetup(
    o.pl ? null : o.url,
    o.hw,
    o.frameSet,
    o.tmp,
    o.seek,
    o.hls
  )
  const proc = spawnFfmpeg(dec.args)
  const errText = proc.stderr
  const pl = o.pl
  const feeder = pl
    ? (async () => {
        for (const b of o.head) await proc.write(b)
        for await (const b of hlsBytes(pl, o.counter, o.head.length))
          await proc.write(b)
      })()
        .catch((e) => {
          proc.kill()
          throw e
        })
        .finally(() => proc.end())
    : Promise.resolve(proc.end())
  const decoded = await dec.fingerprint(proc, o.firstStart, o.fps, o.sink)
  const [code] = await Promise.all([proc.exited, feeder])
  if (code !== 0 || decoded === 0)
    throw new Error(
      `ffmpeg exit ${code}, ${decoded} frames: ${(await errText).slice(0, 300)}`
    )
  return decoded
}
