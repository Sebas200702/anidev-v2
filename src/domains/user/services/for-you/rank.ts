/**
 * Ranks candidate tracks against a taste profile.
 *
 * @module domains/user/services/for-you/rank
 */
import type { TasteProfile } from '@music/repositories/for-you'
import { findTracksByAnime } from '@music/repositories/for-you'
import { systemPlaylistTracksRepository as catalog } from '@music/repositories/system-playlist-tracks'
import {
  FOR_YOU_ANIME_WEIGHT,
  FOR_YOU_ARTIST_WEIGHT,
  FOR_YOU_CANDIDATES_PER_FACET,
  FOR_YOU_GENRE_WEIGHT,
  FOR_YOU_TOP_PER_FACET,
} from './constants'

/**
 * Tracks matching the top artists, anime and genres of `profile`, best first.
 *
 * @remarks A track scores the weight of every facet it matches; ties keep the
 * order they were discovered in (artists, then anime, then genres, each list
 * already best-scored first), so the result is deterministic for given data.
 * Tracks in `excluded` are dropped.
 */
export const rankByTaste = async (
  profile: TasteProfile,
  excluded: Set<number>
): Promise<number[]> => {
  const cap = FOR_YOU_CANDIDATES_PER_FACET
  const top = (ids: number[]) => ids.slice(0, FOR_YOU_TOP_PER_FACET)
  const facets = await Promise.all([
    ...top(profile.artistIds).map(async (id) => ({
      weight: FOR_YOU_ARTIST_WEIGHT,
      ids: await catalog.findTracksByArtist(id, cap),
    })),
    ...top(profile.animeIds).map(async (id) => ({
      weight: FOR_YOU_ANIME_WEIGHT,
      ids: await findTracksByAnime(id, cap),
    })),
    ...top(profile.genreIds).map(async (id) => ({
      weight: FOR_YOU_GENRE_WEIGHT,
      ids: await catalog.findTracksByGenre(id, cap),
    })),
  ])
  const scores = new Map<number, number>()
  for (const { weight, ids } of facets) {
    for (const id of ids) {
      if (excluded.has(id)) continue
      scores.set(id, (scores.get(id) ?? 0) + weight)
    }
  }
  return [...scores.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([id]) => id)
}
