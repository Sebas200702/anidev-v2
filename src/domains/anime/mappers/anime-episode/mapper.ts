/**
 * Maps `episode` rows into episode catalog API payloads.
 *
 * @module domains/anime/mappers/anime-episode/mapper
 */
import type {
  AnimeEpisodeDetail,
  AnimeEpisodeItem,
  EpisodeDB,
} from '@anime/types'
import type { AnimeEpisodePlayback } from '@anime/types/anime-episode.d-types'
import {
  type EpisodeReleaseContext,
  resolveEpisodeRelease,
} from '@anime/utils/episode-release'
import { EPISODE_THUMBNAIL_MEDIA_TYPE } from '@media/constants'
import { buildMediaUrl } from '@media/mappers/media-url'

/** Empty unsigned playback placeholder stored with cached episode metadata. */
const EMPTY_EPISODE_PLAYBACK: AnimeEpisodePlayback = {
  sub: [],
  dub: [],
  subtitles: [],
  languages: [],
}

/**
 * Maps one row to a list item.
 *
 * @remarks
 * Drops `animeId` (implied by the route) and `synopsis` (detail only). The
 * thumbnail is keyed by `episode.id` (the `episode_media` FK) and always
 * resolves: `/media` falls back to the placeholder while no asset exists.
 */
const mapAnimeEpisodeItem = (
  { id, number, title, duration, aired }: EpisodeDB,
  context: EpisodeReleaseContext | undefined
): AnimeEpisodeItem => ({
  id,
  number,
  title,
  duration,
  aired,
  imageUrl: buildMediaUrl({
    entity: 'episode',
    entity_id: id,
    type: EPISODE_THUMBNAIL_MEDIA_TYPE,
  }),
  altImageText: `Image for Episode ${number}: ${title}`,
  release: context
    ? resolveEpisodeRelease(context.facts, context.dated, { number, aired })
    : null,
})

/**
 * Maps a page of rows to {@link AnimeEpisodeItem}s, preserving order.
 *
 * @param rows - `episode` rows already ordered by number
 * @param context - What dates the anime's episodes
 * @returns List items without synopsis
 *
 * @see {@link animeEpisodesService.getEpisodes}
 */
export const mapAnimeEpisodeItems = (
  rows: EpisodeDB[],
  context?: EpisodeReleaseContext
): AnimeEpisodeItem[] => rows.map((row) => mapAnimeEpisodeItem(row, context))

/**
 * Maps one row to an {@link AnimeEpisodeDetail} with its synopsis and playback.
 *
 * @param row - The `episode` row
 * @param context - What dates the anime's episodes
 * @param playback - Per-request signed playback payload; defaults to empty so
 * cached episode metadata never stores signed URLs
 * @returns Detail payload; `duration` / `aired` are the unparsed source text
 *
 * @see {@link animeEpisodesService.getEpisode}
 */
export const mapAnimeEpisodeDetail = (
  row: EpisodeDB,
  context?: EpisodeReleaseContext,
  playback: AnimeEpisodePlayback = EMPTY_EPISODE_PLAYBACK
): AnimeEpisodeDetail => ({
  ...mapAnimeEpisodeItem(row, context),
  synopsis: row.synopsis,
  playback,
  playbackPending: false,
})
