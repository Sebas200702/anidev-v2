/**
 * What the next card announces: the head of the queue, which is what plays.
 *
 * @module domains/player/components/EpisodeOverlay/next-card-content
 */
import type { EpisodeDockLinks } from '@player/components/EpisodeDockBar'
import type { MediaItem } from '@player/types'

/** Title and artwork of the next card; only an episode has a number. */
export interface NextCardContent {
  number?: number
  title: string
  imageUrl?: string
}

/**
 * @param links - The next episode, as the page knows it
 * @param queued - Item that waits at the head of the queue
 */
export const getNextCardContent = (
  links: EpisodeDockLinks,
  queued: MediaItem | undefined
): NextCardContent => {
  const number = queued?.kind === 'episode' ? queued.payload.number : undefined
  const { nextNumber, nextTitle, nextImageUrl } = links
  if (!queued || (number !== undefined && number === nextNumber))
    return {
      number: nextNumber,
      title: nextTitle ?? '',
      imageUrl: nextImageUrl,
    }
  return { number, title: queued.title, imageUrl: queued.artworkUrl }
}

/** What the resume card shows of the episode that is playing. */
export const getResumeContent = (
  item: MediaItem | undefined
): Partial<NextCardContent> =>
  item?.kind === 'episode'
    ? {
        number: item.payload.number,
        title: item.title,
        imageUrl: item.artworkUrl,
      }
    : {}
