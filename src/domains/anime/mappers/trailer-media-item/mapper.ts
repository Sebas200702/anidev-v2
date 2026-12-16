/**
 * Maps an anime's trailer to the unified player's queue item.
 *
 * @module domains/anime/mappers/trailer-media-item/mapper
 * @remarks
 * The catalog keeps the trailer's YouTube id (`anime.trailerYoutubeId`); the
 * media list only holds proxy URLs. The item carries our own artwork (the
 * anime banner): the dock shows it before play, so nothing reaches YouTube
 * until the user presses play. The uid is the resource id (one trailer dock
 * per page). The title already names the anime, so the item has no subtitle:
 * the dock joins title and subtitle into one caption.
 */
import type { TrailerItem } from '@player/types'
import { parseYouTubeRef } from '@player/utils/youtube-ref'

/** What the trailer section of an anime page knows. */
export interface TrailerMediaItemInput {
  animeTitle: string
  /** Own artwork (`/media/...`), never a YouTube thumbnail. */
  artworkUrl?: string
  /** The catalog's YouTube id (or a YouTube link). */
  youtubeId?: string | null
}

/** Builds the trailer item, or `undefined` when no trailer is playable. */
export const mapAnimeTrailerToMediaItem = ({
  animeTitle,
  artworkUrl,
  youtubeId,
}: TrailerMediaItemInput): TrailerItem | undefined => {
  const url = youtubeId?.includes('/')
    ? youtubeId
    : `https://youtu.be/${youtubeId}`
  const ref = youtubeId ? parseYouTubeRef(url) : undefined
  if (!ref) return undefined
  const resourceId = `trailer:${ref.id}`
  return {
    uid: resourceId,
    kind: 'trailer',
    resourceId,
    title: `${animeTitle} · Trailer`,
    artworkUrl: artworkUrl || undefined,
    transition: { crossfadeSeconds: 0, autoAdvance: true },
    payload: { youtubeId: ref.id, startSeconds: ref.startSeconds },
  }
}
