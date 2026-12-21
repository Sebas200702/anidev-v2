/**
 * Decodes the frames of the SAME source a crowd batch claims to come from
 * (S29): resolve the source id, fetch only the covering HLS segments, decode
 * one frame per time and hash it like the indexer does.
 *
 * @module scripts/scene-index/crowd-decode
 * @remarks
 * `decodeAt` mirrors the private one of `spot-check-run.ts`.
 */
import { frameHashes } from '@lib/scene-fingerprint'
import { APP_URL, FRAME_BYTES, FRAME_H, FRAME_W } from './config'
import type { DecodedFrame } from './crowd-types'
import { spawnFfmpeg } from './ffmpeg'
import { frames } from './frame-reader'
import { type ByteCounter, fetchBytes, loadPlaylist } from './hls'
import { pickVariant } from './playlist'
import { fetchUsable } from './resolve-source'
import { coveringSegments } from './spot-check-logic'

const decodeAt = async (
  parts: Uint8Array[],
  offset: number
): Promise<Uint8Array | null> => {
  const proc = spawnFfmpeg([
    ...['-i', 'pipe:0', '-ss', offset.toFixed(3), '-an', '-sn'],
    ...['-frames:v', '1', '-vf', `scale=${FRAME_W}:${FRAME_H}`],
    ...['-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'],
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

const hashSegment = async (
  parts: Uint8Array[],
  start: number,
  offsets: readonly number[]
): Promise<DecodedFrame[]> => {
  const out: DecodedFrame[] = []
  for (const offset of offsets) {
    const raw = await decodeAt(parts, offset)
    if (!raw || raw.length !== FRAME_BYTES) continue
    const h = await frameHashes(raw, FRAME_W, FRAME_H)
    out.push({
      tMs: Math.round((start + offset) * 1000),
      phash: h.phash,
      dhash: h.dhash,
    })
  }
  return out
}

/**
 * Frames of `sourceId` at `timesMs`.
 *
 * @throws {Error} When the source cannot be resolved or read, or when no
 * frame could be decoded at all (our failure, never the contributor's)
 */
export const decodeFramesAt = async (
  animeId: number,
  episode: number,
  sourceId: string,
  timesMs: readonly number[],
  counter: ByteCounter
): Promise<DecodedFrame[]> => {
  const list = (await fetchUsable(animeId, episode)) as {
    id?: string
    url: string
    format: string
  }[]
  const src = list.find((s) => s.id === sourceId)
  if (!src) throw new Error(`source ${sourceId} unresolvable`)
  if (src.format !== 'hls') throw new Error('not hls')
  const url = `${APP_URL}${src.url}`
  const master = new TextDecoder().decode(await fetchBytes(url, counter))
  const pl = await loadPlaylist(pickVariant(master, url)?.url ?? url)
  if (pl.encrypted) throw new Error('encrypted playlist')
  const init = pl.init ? await fetchBytes(pl.init, counter) : null
  const out: DecodedFrame[] = []
  for (const seg of coveringSegments(pl, timesMs)) {
    const bytes = await fetchBytes(pl.segments[seg.index].url, counter)
    const parts = init ? [init, bytes] : [bytes]
    out.push(...(await hashSegment(parts, seg.start, seg.offsets)))
  }
  if (out.length === 0) throw new Error('no frame decoded')
  return out
}
