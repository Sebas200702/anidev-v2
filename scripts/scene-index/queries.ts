/**
 * Ground-truth query frames: positives (indexed episodes) and negatives.
 *
 * @module scripts/scene-index/queries
 *
 * @remarks
 * JPEGs keep the stream's own resolution (not 320x180) beside a JSON file
 * with the truth. Primary positives are cut from the indexing pass itself
 * (see `index-episode.ts`); secondary positives and negatives fetch only the
 * single HLS segment around the timestamp (a few hundred KB), never the
 * episode. Existing files are kept, so reruns are idempotent.
 */
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { paths } from './config'
import { spawnFfmpeg, stillArgs } from './ffmpeg'
import { fetchBytes, loadPlaylist } from './hls'
import { probe } from './probe'
import { type Playlist, segmentAt } from './playlist'
import type { PlayableSource, QueryTruth } from './types'

const playlists = new Map<string, Promise<Playlist>>()

const playlistOf = (url: string): Promise<Playlist> => {
  if (!playlists.has(url)) playlists.set(url, loadPlaylist(url))
  return playlists.get(url) as Promise<Playlist>
}

/** Duration of the episode behind `src`, in seconds. */
export const durationOf = async (src: PlayableSource): Promise<number> =>
  src.format === 'hls'
    ? (await playlistOf(src.url)).durationSec
    : (await probe(src.url)).durationSec

/** Writes one native-resolution frame at `t` seconds of `src` to `out`. */
const stillAt = async (
  src: PlayableSource,
  t: number,
  out: string
): Promise<void> => {
  let args: string[]
  let feed: Uint8Array | undefined
  if (src.format === 'hls') {
    const pl = await playlistOf(src.url)
    if (pl.encrypted) throw new Error('encrypted playlist')
    const { index, start } = segmentAt(pl, t)
    const parts = [
      ...(pl.init ? [await fetchBytes(pl.init)] : []),
      await fetchBytes(pl.segments[index].url),
    ]
    feed = Buffer.concat(parts)
    args = stillArgs(null, t - start, out)
  } else args = stillArgs(src.url, t, out, false)
  const proc = spawnFfmpeg(args)
  if (feed) await proc.write(feed)
  proc.end()
  const err = await proc.stderr
  if ((await proc.exited) !== 0 || !existsSync(out))
    throw new Error(`still failed: ${err.slice(0, 200)}`)
}

export const queryFile = (
  kind: 'positive' | 'negative',
  id: string
): string => {
  mkdirSync(join(paths.queryDir, kind), { recursive: true })
  return join(paths.queryDir, kind, `${id}.jpg`)
}

const writeTruth = (file: string, truth: Omit<QueryTruth, 'file'>): void =>
  writeFileSync(
    file.replace(/\.jpg$/, '.json'),
    JSON.stringify({ ...truth, file })
  )

/** Registers a JPEG the indexing pass already cut (copied; one frame can serve two slots). */
export const adoptPositive = (
  jpg: string,
  id: string,
  truth: QueryTruth['truth'],
  src: PlayableSource
): void => {
  const file = queryFile('positive', id)
  copyFileSync(jpg, file)
  const s = { malId: truth?.malId ?? 0, episode: truth?.episode ?? 0 }
  writeTruth(file, {
    id,
    kind: 'positive',
    truth,
    source: { ...s, provider: src.provider, role: 'primary' },
    height: src.height,
  })
}

/** A positive still at absolute time `t` (secondary provider by default). */
export const saveSecondary = async (
  id: string,
  malId: number,
  episode: number,
  t: number,
  src: PlayableSource,
  role: 'primary' | 'secondary' = 'secondary'
) => {
  const file = queryFile('positive', id)
  if (existsSync(file)) return
  await stillAt(src, t, file)
  writeTruth(file, {
    id,
    kind: 'positive',
    truth: { malId, episode, t },
    source: { malId, episode, provider: src.provider, role },
    height: src.height,
  })
}

/** One negative frame of a non-indexed anime at `t` seconds. */
export const saveNegative = async (
  malId: number,
  episode: number,
  n: number,
  t: number,
  src: PlayableSource,
  negative?: QueryTruth['negative']
) => {
  const id = `${malId}-${episode}-${n}`
  const file = queryFile('negative', id)
  if (existsSync(file)) return
  await stillAt(src, t, file)
  writeTruth(file, {
    id,
    kind: 'negative',
    truth: null,
    source: { malId, episode, provider: src.provider, role: 'primary' },
    height: src.height,
    ...(negative ? { negative } : {}),
  })
}
