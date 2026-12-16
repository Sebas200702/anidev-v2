/**
 * Types of the media items mapper.
 *
 * @module domains/media/mappers/media-items/types
 */
import type { MediaSource } from '@media/mappers/media-assets'
import type { MediaSize } from '@media/types/media-types'

/** One stored asset with the `/media` URL that serves exactly it. */
export interface MediaItem {
  id: number
  mediaType: string
  size: MediaSize
  source: MediaSource
  url: string
}
