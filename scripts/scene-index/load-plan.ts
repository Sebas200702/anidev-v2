/**
 * Pure parts of the scene-frame loader: which episodes are still pending, how
 * they are batched, and the index-time filter (T22) over a batch plus the
 * rows already in the table.
 *
 * @module scripts/scene-index/load-plan
 */
import { flagSharedFrames, isFlatFrame } from '@lib/scene-fingerprint'
import { FILTER_DEFAULTS } from './eval-filter'
import type { EpisodeRef, LoadedFrame } from './load-episodes'

export const episodeKey = (malId: number, episode: number): string =>
  `${malId}:${episode}`

/** Episodes to load, with what was left out and why. */
export interface LoadPlan {
  pending: EpisodeRef[]
  alreadyLoaded: number
  unknownAnime: number[]
}

/**
 * Splits the finished episodes into pending ones and skipped ones. Idempotent
 * by construction: an episode already present in `loaded` is never read again.
 */
export const planEpisodes = (
  found: readonly EpisodeRef[],
  loaded: ReadonlySet<string>,
  knownAnime: ReadonlySet<number>
): LoadPlan => {
  const pending: EpisodeRef[] = []
  const unknown = new Set<number>()
  let alreadyLoaded = 0
  for (const ep of found) {
    if (loaded.has(episodeKey(ep.malId, ep.episode))) alreadyLoaded++
    else if (!knownAnime.has(ep.malId)) unknown.add(ep.malId)
    else pending.push(ep)
  }
  return { pending, alreadyLoaded, unknownAnime: [...unknown] }
}

/** Groups episodes so each batch holds about `maxRows` frame records. */
export const batchEpisodes = (
  episodes: readonly EpisodeRef[],
  maxRows: number
): EpisodeRef[][] => {
  const batches: EpisodeRef[][] = []
  let current: EpisodeRef[] = []
  let rows = 0
  for (const ep of episodes) {
    if (current.length > 0 && rows + ep.rows > maxRows) {
      batches.push(current)
      current = []
      rows = 0
    }
    current.push(ep)
    rows += ep.rows
  }
  if (current.length > 0) batches.push(current)
  return batches
}

/** Hash columns of the rows already stored, `ids` being their `scene_frame.id`. */
export interface ExistingColumns {
  ids: number[]
  animeIds: number[]
  phash: bigint[]
  dhash: bigint[]
}

export interface BatchFilterResult {
  /** New frames to insert. */
  keep: LoadedFrame[]
  /** Stored rows now shared with a frame of another anime: delete them. */
  deleteIds: number[]
  stats: { read: number; flat: number; shared: number; kept: number }
}

const hi = (h: bigint) => Number(h >> 32n)
const lo = (h: bigint) => Number(h & 0xffffffffn)

/**
 * The T22 index filter over `fresh` frames and the stored rows: flat frames
 * (Color Layout AC flatness <= 2) and frames whose pHash+dHash lie within
 * Hamming radius 4 of a frame of another anime are non-discriminative. The
 * shared pass runs over the stored rows plus the whole batch, so it gives the
 * same verdicts as filtering the union at once; stored rows it flags are
 * returned for deletion.
 */
export const filterBatch = (
  existing: ExistingColumns,
  fresh: readonly LoadedFrame[],
  opts = FILTER_DEFAULTS
): BatchFilterResult => {
  const e = existing.ids.length
  const n = e + fresh.length
  const group = new Uint32Array(n)
  const words = [0, 1, 2, 3].map(() => new Uint32Array(n))
  const put = (i: number, animeId: number, p: bigint, d: bigint) => {
    group[i] = animeId
    words[0][i] = hi(p)
    words[1][i] = lo(p)
    words[2][i] = hi(d)
    words[3][i] = lo(d)
  }
  for (let i = 0; i < e; i++)
    put(i, existing.animeIds[i], existing.phash[i], existing.dhash[i])
  for (const [i, f] of fresh.entries()) put(e + i, f.animeId, f.phash, f.dhash)
  const shared = flagSharedFrames(
    {
      group,
      phashHi: words[0],
      phashLo: words[1],
      dhashHi: words[2],
      dhashLo: words[3],
    },
    { radius: opts.radius, minGroups: opts.minGroups }
  )
  const keep: LoadedFrame[] = []
  const stats = { read: fresh.length, flat: 0, shared: 0, kept: 0 }
  fresh.forEach((f, i) => {
    const flat = isFlatFrame(f.cl, opts.maxFlatness)
    if (flat) stats.flat++
    if (shared[e + i]) stats.shared++
    if (!flat && !shared[e + i]) keep.push(f)
  })
  stats.kept = keep.length
  const deleteIds = existing.ids.filter((_, i) => shared[i] === 1)
  return { keep, deleteIds, stats }
}
