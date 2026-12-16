/**
 * Maps `anime_media` rows into anime media API payloads.
 *
 * @module domains/anime/mappers/anime-media/mapper
 */
import type { AnimeMediaItem } from '@anime/types'
import { mapMediaItems } from '@media/mappers/media-items'
import type { MediaAsset } from '@media/types/media-types'

/**
 * Maps every asset of one anime to an {@link AnimeMediaItem}, preserving order.
 *
 * @param malId - Parent anime MAL ID
 * @param assets - All of the anime's rows, ordered by priority then id
 * @returns Items with origin-relative proxy URLs
 *
 * @see {@link mapMediaItems} — how each URL keeps pointing at its asset
 */
export const mapAnimeMediaItems = (
  malId: number,
  assets: MediaAsset[]
): AnimeMediaItem[] => mapMediaItems('anime', malId, assets)
