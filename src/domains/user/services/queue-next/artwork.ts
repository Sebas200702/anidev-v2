/**
 * The metadata a queued first episode or chapter needs to look complete.
 *
 * @module domains/user/services/queue-next/artwork
 */
import { EPISODE_THUMBNAIL_MEDIA_TYPE } from '@media/constants'
import { buildMediaUrl } from '@media/mappers/media-url'

/** A title the queue goes on to, with what its first item shows. */
export interface QueueTitle {
  malId: number
  title: string
  /** Poster (anime) or cover (manga). */
  artworkUrl: string
  /** Title of episode 1, when the catalog has it. */
  episodeTitle?: string
  /** Thumbnail of episode 1, when the catalog has it. */
  episodeImageUrl?: string
}

/** A catalog row with the optional first episode joined in. */
export interface AnimeQueueRow {
  malId: number
  title: string
  episodeId?: number | null
  episodeTitle?: string | null
}

/** Builds the queue answer of an anime row. */
export const toAnimeQueueTitle = (row: AnimeQueueRow): QueueTitle => ({
  malId: row.malId,
  title: row.title,
  artworkUrl: buildMediaUrl({
    entity: 'anime',
    entity_id: row.malId,
    type: 'poster',
    size: 'large',
    source: 'myanimelist',
  }),
  ...(row.episodeId
    ? {
        ...(row.episodeTitle ? { episodeTitle: row.episodeTitle } : {}),
        episodeImageUrl: buildMediaUrl({
          entity: 'episode',
          entity_id: row.episodeId,
          type: EPISODE_THUMBNAIL_MEDIA_TYPE,
        }),
      }
    : {}),
})

/** Builds the queue answer of a manga row. */
export const toMangaQueueTitle = (row: {
  malId: number
  title: string
}): QueueTitle => ({
  malId: row.malId,
  title: row.title,
  artworkUrl: buildMediaUrl({
    entity: 'manga',
    entity_id: row.malId,
    type: 'cover',
    size: 'large',
  }),
})
