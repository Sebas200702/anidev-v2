/**
 * One spot-check (S28 d): resolve the source, fetch only the segments that
 * cover k random stored timestamps, decode and hash those frames, compare.
 *
 * @module scripts/scene-index/spot-check-run
 */
import { frameHashes } from '@lib/scene-fingerprint'
import { APP_URL, FRAME_BYTES, FRAME_H, FRAME_W } from './config'
import { spawnFfmpeg } from './ffmpeg'
import { frames } from './frame-reader'
import { fetchBytes, loadPlaylist } from './hls'
import { pickVariant } from './playlist'
import { fetchUsable } from './resolve-source'
import type { EpisodeResult } from './spot-check-aggregate'
import {
  coveringSegments,
  nearestMatch,
  pickTimestamps,
  type StoredFrame,
} from './spot-check-logic'

/** Decodes the frame `offset` seconds into the (init +) segment bytes. */
const decodeAt = async (
  parts: Uint8Array[],
  offset: number
): Promise<Uint8Array | null> => {
  const proc = spawnFfmpeg([
    '-i',
    'pipe:0',
    '-ss',
    offset.toFixed(3),
    '-an',
    '-sn',
    '-frames:v',
    '1',
    '-vf',
    `scale=${FRAME_W}:${FRAME_H}`,
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    'pipe:1',
  ])
  const feed = (async () => {
    for (const p of parts) await proc.write(p)
    proc.end()
  })()
  let frame: Uint8Array | null = null
  for await (const f of frames(proc.stdout)) {
    frame ??= f
    if (frame.length === FRAME_BYTES) break
  }
  proc.kill()
  await Promise.all([feed, proc.exited])
  return frame
}

const timed = async <T>(f: () => Promise<T>): Promise<[T, number]> => {
  const t = performance.now()
  const v = await f()
  return [v, performance.now() - t]
}

/** Throws when the episode cannot be spot-checked (no HLS, encrypted, ...). */
export const checkEpisode = async (
  malId: number,
  ep: number,
  stored: readonly (StoredFrame & { segment: string | null })[],
  source: string | null,
  k: number,
  next: () => number
): Promise<EpisodeResult> => {
  const counter = { bytes: 0 }
  let sameSource = false
  const [pl, resolveMs] = await timed(async () => {
    // Same provider as the indexed frames: other encodes have another timeline.
    const list = await fetchUsable(malId, ep)
    const src = list.find((x) => x.provider === source) ?? list[0]
    if (!src) throw new Error('no source')
    if (src.format !== 'hls') throw new Error('not hls')
    const url = `${APP_URL}${src.url}`
    const master = new TextDecoder().decode(await fetchBytes(url, counter))
    const playlist = await loadPlaylist(pickVariant(master, url)?.url ?? url)
    if (playlist.encrypted) throw new Error('encrypted playlist')
    sameSource = src.provider === source
    return playlist
  })
  const times = pickTimestamps(stored, k, next)
  const segs = coveringSegments(pl, times)
  const r: EpisodeResult = {
    malId,
    ep,
    resolveMs,
    downloadMs: 0,
    decodeMs: 0,
    hashMs: 0,
    bytes: 0,
    segments: segs.length,
    distances: [],
    sameSource,
  }
  const [init, initMs] = await timed(async () =>
    pl.init ? fetchBytes(pl.init, counter) : null
  )
  r.downloadMs += initMs
  for (const seg of segs) {
    const [bytes, dl] = await timed(() =>
      fetchBytes(pl.segments[seg.index].url, counter)
    )
    r.downloadMs += dl
    for (const offset of seg.offsets) {
      const [raw, dec] = await timed(() =>
        decodeAt(init ? [init, bytes] : [bytes], offset)
      )
      r.decodeMs += dec
      if (!raw) {
        r.distances.push(null)
        continue
      }
      const [h, hashMs] = await timed(() => frameHashes(raw, FRAME_W, FRAME_H))
      r.hashMs += hashMs
      const tMs = Math.round((seg.start + offset) * 1000)
      r.distances.push(nearestMatch(h, stored, tMs)?.dist ?? null)
    }
  }
  r.bytes = counter.bytes
  return r
}
