/**
 * "Anime" mixes: one per top anime of the user.
 *
 * @module domains/user/services/for-you/mixes/anime
 */
import {
  findTracksByAnime,
  findTracksBySimilarAnime,
} from '@music/repositories/for-you'
import {
  ANIME_MIX_LIMIT,
  FOR_YOU_CANDIDATES_PER_FACET,
  FOR_YOU_TRACK_LIMIT,
} from '@user/services/for-you/constants'
import type { MixContext, RawMix } from '@user/services/for-you/types'

/** `anime:<id>`: the anime's OP/ED first, then tracks of anime sharing genres. */
export const buildAnimeMixes = async ({
  profile,
}: MixContext): Promise<RawMix[]> =>
  Promise.all(
    profile.animeIds.slice(0, ANIME_MIX_LIMIT).map(async (id) => {
      const [own, similar] = await Promise.all([
        findTracksByAnime(id, FOR_YOU_CANDIDATES_PER_FACET),
        findTracksBySimilarAnime(id, FOR_YOU_CANDIDATES_PER_FACET),
      ])
      return {
        key: `anime:${id}`,
        kind: 'anime' as const,
        seed: { type: 'anime' as const, id },
        trackIds: [...new Set([...own, ...similar])].slice(
          0,
          FOR_YOU_TRACK_LIMIT
        ),
      }
    })
  )
