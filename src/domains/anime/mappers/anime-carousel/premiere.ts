/**
 * The premiere lock of a slide.
 *
 * @module domains/anime/mappers/anime-carousel/premiere
 */
import { resolvePremiere } from '@anime/utils/episode-release'
import type { MapCarouselItemInput } from './types'

const toDay = (value: Date | null | undefined) =>
  value?.toISOString().slice(0, 10) ?? null

/** `release` of episode 1, only for an anime that has not started. */
export const premiereOf = (anime: MapCarouselItemInput['anime']) => {
  const release = resolvePremiere({
    status: anime.status,
    broadcastDay: anime.broadcastDay,
    broadcastTime: anime.broadcastTime,
    airedFrom: toDay(anime.airedFrom),
    airedTo: toDay(anime.airedTo),
    episodes: anime.episodes,
  })
  return release ? { release } : {}
}
