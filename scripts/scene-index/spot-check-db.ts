/**
 * Stored-frame queries of the spot-check bench (S28 d).
 *
 * @module scripts/scene-index/spot-check-db
 */
import type { Client } from 'pg'
import type { StoredFrame } from './spot-check-logic'

export interface EpisodeRef {
  animeId: number
  episode: number
}

/** Every indexed episode with at least `minFrames` frames. */
export const indexedEpisodes = async (
  c: Client,
  minFrames = 200
): Promise<EpisodeRef[]> => {
  const { rows } = await c.query(
    `SELECT anime_id, episode FROM scene_frame
     GROUP BY anime_id, episode HAVING count(*) >= $1
     ORDER BY anime_id, episode`,
    [minFrames]
  )
  return rows.map((r) => ({ animeId: r.anime_id, episode: r.episode }))
}

/** Stored frames of one episode (hashes as bigint, `segment` for op/ed). */
export const episodeFrames = async (
  c: Client,
  e: EpisodeRef
): Promise<(StoredFrame & { segment: string | null })[]> => {
  const { rows } = await c.query(
    `SELECT pts_ms, phash, dhash, segment FROM scene_frame
     WHERE anime_id = $1 AND episode = $2 ORDER BY pts_ms`,
    [e.animeId, e.episode]
  )
  return rows.map((r) => ({
    ptsMs: r.pts_ms,
    phash: BigInt(r.phash),
    dhash: BigInt(r.dhash),
    segment: r.segment,
  }))
}

/** One episode per anime first (shuffled by `next`), then the rest. */
export const spreadAnime = (
  all: readonly EpisodeRef[],
  next: () => number
): EpisodeRef[] => {
  const shuffled = [...all]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const seen = new Set<number>()
  const first = shuffled.filter(
    (e) => !seen.has(e.animeId) && seen.add(e.animeId)
  )
  return [...first, ...shuffled.filter((e) => !first.includes(e))]
}

/** Provider the frames of an episode were decoded from. */
export const episodeSource = async (
  c: Client,
  e: EpisodeRef
): Promise<string | null> => {
  const { rows } = await c.query(
    'SELECT source FROM scene_frame WHERE anime_id = $1 AND episode = $2 LIMIT 1',
    [e.animeId, e.episode]
  )
  return rows[0]?.source ?? null
}
