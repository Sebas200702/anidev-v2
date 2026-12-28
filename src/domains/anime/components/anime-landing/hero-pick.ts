/**
 * Which title the anime landing opens on and which lead the season beside it.
 *
 * @module domains/anime/components/anime-landing/hero-pick
 */
import type { AnimeCard, SeasonFeature } from '@anime/types'
import { buildMediaUrl } from '@media/mappers/media-url'

/**
 * @param feature - The season's best-known anime with a banner
 * @param leaders - The season's most followed, in order
 * @returns The feature's poster and place among the leaders (`null` when it is
 * not one of them) and the other leaders with their place
 */
export const heroPick = (
  feature: SeasonFeature | null,
  leaders: readonly AnimeCard[]
) => {
  const index = leaders.findIndex((anime) => anime.malId === feature?.malId)
  const lead = leaders[index]
  const poster = feature
    ? (lead?.imageUrl ??
      buildMediaUrl({
        entity: 'anime',
        entity_id: feature.malId,
        type: 'poster',
        size: 'large',
        source: 'myanimelist',
      }))
    : null
  return {
    poster,
    rank: index < 0 ? null : index + 1,
    score: lead?.score ?? null,
    others: leaders
      .map((anime, place) => ({ anime, rank: place + 1 }))
      .filter(({ anime }) => anime.malId !== feature?.malId)
      .slice(0, feature ? 4 : 5),
  }
}
