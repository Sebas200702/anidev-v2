/**
 * Domain types for the anime episode catalog API.
 *
 * @module domains/anime/types/anime-episode
 */
import type {
  animeEpisodeDetailSchema,
  animeEpisodeItemSchema,
  animeEpisodePlaybackSchema,
  animeEpisodePlaybackSourceSchema,
  animeEpisodeSubtitleSchema,
  playbackLanguageOptionSchema,
} from '@anime/schemas/anime-episode-schema'
import type { z } from 'zod'

/**
 * One episode in a list page (no synopsis).
 *
 * @see {@link animeEpisodesService.getEpisodes}
 */
export type AnimeEpisodeItem = z.infer<typeof animeEpisodeItemSchema>

/**
 * One signed playback source on an episode detail payload.
 */
export type AnimeEpisodePlaybackSource = z.infer<
  typeof animeEpisodePlaybackSourceSchema
>

/**
 * One signed subtitle track on an episode detail payload.
 */
export type AnimeEpisodeSubtitle = z.infer<typeof animeEpisodeSubtitleSchema>

/**
 * One selectable language of an episode with its ordered candidate source ids.
 */
export type PlaybackLanguageOption = z.infer<
  typeof playbackLanguageOptionSchema
>

/**
 * Per-request signed playback sources (`sub`/`dub`) and subtitles.
 */
export type AnimeEpisodePlayback = z.infer<typeof animeEpisodePlaybackSchema>

/**
 * One episode with its synopsis and per-request signed playback.
 *
 * @see {@link animeEpisodesService.getEpisode}
 */
export type AnimeEpisodeDetail = z.infer<typeof animeEpisodeDetailSchema>
