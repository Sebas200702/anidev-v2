/**
 * Data shapes the episode engine works with.
 *
 * @module domains/player/engines/episode/types
 * @remarks
 * Mirrors the playback payload of `/api/anime/:malId/episodes/:number/playback`.
 * Sources carry signed, short-lived URLs, so they are held in memory only and
 * never in a queue item.
 */
import type { PlaybackLanguageOption } from '@anime/types/anime-episode.d-types'
import type { SourceSkipTime } from '@streaming/schemas'

export type { PlaybackLanguageOption }

/** A different server of the same audio and subtitles at another quality. */
export interface AlternativeQuality {
  /** Ref of the source that plays this quality. */
  id: string
  /** Vertical resolution in pixels. */
  height: number
}

/** One playable, signed source of an episode. */
export interface EpisodePlaybackSource {
  id: string
  provider: string
  serverName: string | null
  format: string
  quality: string | null
  priority: number
  url: string
  audioLanguage?: string
  subtitleType?: 'softsub' | 'hardsub' | 'none'
  hardsubLanguage?: string | null
  hasSubtitles?: boolean
  /**
   * WebVTT storyboard for timeline previews (`sprite.jpg#xywh=x,y,w,h` per
   * frame). Optional: no source sends one yet, and the old Video.js player
   * never received it either.
   */
  thumbnailsUrl?: string
  /** Opening/ending of this source's own file; they win over AniSkip. */
  skipTimes?: SourceSkipTime[]
  /**
   * Single-quality siblings the server found for the same audio (case D of the
   * quality normalization). Optional: older responses do not send it.
   */
  alternativeQualities?: AlternativeQuality[]
}

/** One provider subtitle track. */
export interface EpisodeSubtitleTrack {
  id: number
  /** Source the track belongs to (`EpisodePlaybackSource.provider`). */
  provider?: string
  language: string
  label?: string
  url: string
}

/** One WebVTT subtitle track offered to the viewer. */
export interface EpisodeSubtitle {
  /** WebVTT file URL. */
  src: string
  /** BCP 47 language tag, e.g. `es` or `en`. */
  srcLang: string
  /** Human-readable label shown in the subtitles menu. */
  label: string
  /** Whether the track starts selected. */
  default?: boolean
}

/** Playback payload an episode renders. */
export interface PlaybackData {
  sources: { sub: EpisodePlaybackSource[]; dub: EpisodePlaybackSource[] }
  subtitles: EpisodeSubtitleTrack[]
  languages: PlaybackLanguageOption[]
}
