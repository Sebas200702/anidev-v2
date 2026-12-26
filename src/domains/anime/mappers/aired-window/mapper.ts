/**
 * What the watch page offers around an episode, without unaired ones.
 *
 * @module domains/anime/mappers/aired-window/mapper
 */
import type { AnimeEpisodeItem } from '@anime/types'
import { isReleased } from '@anime/utils/episode-release'
import { UPCOMING_EPISODES_LIMIT } from '@player/utils/next-episode'

interface Input {
  episode: Pick<AnimeEpisodeItem, 'number' | 'release'>
  window: { list: readonly AnimeEpisodeItem[]; total: number }
  now: number
  hrefFor: (number: number) => string
}

/** @returns The lock of the episode, its next one and the queue seed (JSON) */
export const mapAiredWindow = ({ episode, window, now, hrefFor }: Input) => {
  const number = episode.number + 1
  const listed = window.list.find((item) => item.number === number)
  const isNextAired = !listed || isReleased(listed.release, now)
  const upcoming = window.list
    .filter((item) => item.number >= number && isReleased(item.release, now))
    .slice(0, UPCOMING_EPISODES_LIMIT)
    .map((item) => ({
      n: item.number,
      t: item.title || `Episode ${item.number}`,
      i: item.imageUrl || undefined,
    }))
  return {
    isLocked: !isReleased(episode.release, now),
    nextEpisode: isNextAired ? listed : undefined,
    nextEpisodeHref:
      episode.number < window.total && isNextAired
        ? hrefFor(number)
        : undefined,
    upcoming: JSON.stringify(upcoming),
  }
}
