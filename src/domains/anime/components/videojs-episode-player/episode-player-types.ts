/**
 * Public types for the episode player island.
 *
 * @module anime/components/videojs-episode-player/types
 */
import type { ReactNode } from 'react'
import type { PlaybackLanguageOption } from '@anime/types/anime-episode.d-types'
import type { EpisodePlayerProps as EpisodeSourcesProps } from '../episode-player/types'
import type { ChaptersLoader } from './use-episode-chapters-src'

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

/** One server entry of the "Avanzado" group; shows the name only. */
export interface ServerMenuOption {
  id: number
  name: string
}

/** Everything the "Idioma" menu needs from the watch section. */
export interface LanguageMenuModel {
  languages: readonly PlaybackLanguageOption[]
  /** Key (`sub:es`) of the chosen option. */
  selectedKey: string | null
  onSelect: (key: string) => void
  /** Servers of the chosen option, in fallback order. */
  servers: readonly ServerMenuOption[]
  activeServerId: number | null
  onServerSelect: (id: number) => void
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
  /** Model of the "Idioma" control; the menu is hidden when absent. */
  languageMenu?: LanguageMenuModel
  /** Extra player-aware children (e.g. progress sync) rendered inside the player. */
  children?: ReactNode
}

/** Props for the watch-page section: player, episode header and language menu. */
export interface WatchEpisodePlayerProps extends EpisodeSourcesProps {
  /** Languages the episode can be watched in, each with ordered candidates. */
  languages: PlaybackLanguageOption[]
  /** Preferred BCP-47 tag; tried before `navigator.languages`. Not persisted. */
  preferredLanguage?: string
  /** Parent anime title, shown as the kicker above the episode title. */
  animeTitle: string
  /** Episode runtime as stored (e.g. `24 min`). */
  duration?: string | null
  /** Air date as stored. */
  aired?: string | null
  previousEpisodeHref?: string
  nextEpisodeHref?: string
  /** `true` while providers are still resolving; enables polling. */
  pending?: boolean
  /** Playback endpoint polled while `pending` (same-origin, `no-store`). */
  playbackUrl?: string
}
