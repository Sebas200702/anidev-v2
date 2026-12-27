/**
 * Gallery fixtures of the character and person media section.
 *
 * @module domains/people/showcase/fixtures-media
 * @remarks Also the sample payload of the cache shape guard.
 */
import type { AnimeMediaItem } from '@anime/types'
import { MediaSize } from '@media/types/media-types'

/** `count` stored portraits of one person. */
export const mediaItemsFixture = (count: number): AnimeMediaItem[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    mediaType: 'poster',
    size: MediaSize.DEFAULT,
    source: 'myanimelist',
    url: `/media/staff/81/poster/default/${index + 1}?source=myanimelist`,
  }))
