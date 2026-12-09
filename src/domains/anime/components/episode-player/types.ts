/**
 * Self-contained types for the EpisodePlayer React island.
 *
 * @module domains/anime/components/episode-player/types
 */

export interface EpisodePlaybackSource {
  id: number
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
}

export interface EpisodeSubtitleTrack {
  id: number
  language: string
  label?: string
  url: string
}

export interface EpisodePlayerProps {
  malId: number
  /** Surrogate episode primary key required by `/api/user/watch-progress`. */
  episodeId?: number
  episodeNumber: number
  episodeTitle?: string
  poster?: string | null
  sources: {
    sub: EpisodePlaybackSource[]
    dub: EpisodePlaybackSource[]
  }
  subtitles: EpisodeSubtitleTrack[]
  initialTime?: number
}

export type AudioTrackGroup = 'sub' | 'dub'

export interface QualityOption {
  levelIndex: number
  height: number
  label: string
}

export type PlayerStatus = 'idle' | 'loading' | 'ready' | 'error'
