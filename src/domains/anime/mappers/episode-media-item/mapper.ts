/**
 * Maps an anime episode to the unified player's queue item.
 *
 * @module domains/anime/mappers/episode-media-item/mapper
 * @remarks
 * The payload only references the episode: signed stream URLs expire, so the
 * episode engine resolves its sources when it activates. The uid is the
 * resource id (one dock per episode page), and the item never advances the
 * queue by itself: the next-episode flow is a user action.
 */
import type { EpisodeItem } from '@player/types'

/** Fields of an episode the player needs. */
export interface EpisodeMediaItemInput {
  malId: number
  animeTitle: string
  /** Anime poster, when known. */
  posterUrl?: string
  episode: {
    /** Surrogate episode key used by watch progress. */
    id: number
    number: number
    title: string
    imageUrl?: string
  }
}

/** Builds the queue item of an episode. */
export const mapEpisodeToMediaItem = ({
  malId,
  animeTitle,
  posterUrl,
  episode,
}: EpisodeMediaItemInput): EpisodeItem => {
  const resourceId = `episode:${malId}:${episode.number}`
  return {
    uid: resourceId,
    kind: 'episode',
    resourceId,
    title: episode.title || `Episodio ${episode.number}`,
    subtitle: animeTitle,
    artworkUrl: episode.imageUrl || undefined,
    transition: { crossfadeSeconds: 0, autoAdvance: false },
    context: { kind: 'anime', id: String(malId) },
    payload: {
      malId,
      episodeId: String(episode.id),
      number: episode.number,
      posterUrl: posterUrl || undefined,
    },
  }
}
