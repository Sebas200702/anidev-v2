/**
 * Public types for the episode player island.
 *
 * @module anime/components/videojs-episode-player/types
 */
import type { ReactNode } from 'react'
import type { ChaptersLoader } from './use-episode-chapters-src'
import type { EpisodePlayerProps as EpisodeSourcesProps } from '../episode-player/types'

/** One WebVTT subtitle track offered to the viewer. */
export interface EpisodePlayerSubtitle {
  /** WebVTT file URL. Video.js 10 only renders WebVTT. */
  src: string
  /** BCP 47 language tag, e.g. `es` or `en`. */
  srcLang: string
  /** Human-readable label shown in the subtitles menu. */
  label: string
  /** Whether the track starts selected. */
  default?: boolean
}

/** Props accepted by {@link EpisodePlayer}. */
export interface EpisodePlayerProps {
  /** Media source URL (HLS manifest or direct video file). */
  src: string
  /** Stream format (e.g. `'hls'`, `'mp4'`). Defaults to `'hls'`. */
  format?: string
  /** Episode title, used as the player's accessible label. */
  title: string
  /** Subtitle tracks, WebVTT only. */
  subtitles?: readonly EpisodePlayerSubtitle[]
  /**
   * Loads skip segments (opening, ending, ...) for the real video duration;
   * they become the chapters track and drive the skip button.
   */
  loadChapters?: ChaptersLoader
  /** WebVTT storyboard used for scrub thumbnails. */
  thumbnailsSrc?: string
  /** Chapter titles that get a "skip" button while they play. */
  skippableChapters?: readonly string[]
  /** Link to the next episode, shown as a control-bar button. */
  nextEpisodeHref?: string
  /** Extra player-aware children (e.g. progress sync) rendered inside the player. */
  children?: ReactNode
}

/** Props for the watch-page section: player, episode header and source picker. */
export interface WatchEpisodePlayerProps extends EpisodeSourcesProps {
  /** Parent anime title, shown as the kicker above the episode title. */
  animeTitle: string
  /** Episode runtime as stored (e.g. `24 min`). */
  duration?: string | null
  /** Air date as stored. */
  aired?: string | null
  previousEpisodeHref?: string
  nextEpisodeHref?: string
}
