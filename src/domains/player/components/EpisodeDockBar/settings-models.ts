/**
 * Models of the episode settings: what the aside's episode tree reads and
 * acts on, built by `buildTickets` from the session.
 *
 * @module domains/player/components/EpisodeDockBar/settings-models
 */
import type { EnhanceTicketProps } from '@player/components/enhance-ticket'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'
import type { ServerEntry } from '@player/engines/episode/session'
import type { QualityPref } from '@player/types'

/** Audio, subtitles and the advanced server pick. */
export interface LanguageMenuProps {
  languages: readonly PlaybackLanguageOption[]
  selectedKey: string | null
  /** Languages that only come in another cut than the room's. */
  offKeys?: readonly string[]
  /** The soft subtitle track is turned off. */
  isSubtitleOff?: boolean
  /** Label of the original audio, e.g. `Japanese`. */
  originalLabel?: string
  servers: readonly ServerEntry[]
  activeServerId: string | null
  onSelectLanguage: (key: string) => void
  onSelectSubtitle: (language: string | null) => void
  onSelectServer: (id: string) => void
}

/** Auto plus every available quality. */
export interface QualityMenuProps {
  heights: readonly number[]
  quality: 'auto' | number
  onSelect: (quality: 'auto' | number) => void
  /** Quality kept for the next episodes. */
  remembered?: QualityPref['mode']
  onRemember?: (mode: QualityPref['mode']) => void
}

/** Playback speed. */
export interface RateMenuProps {
  rate: number
  onSelect: (rate: number) => void
}

/** Every episode setting model, plus the short values for summaries. */
export interface EpisodeTicketsProps {
  languageValue: string
  qualityValue: string
  language: LanguageMenuProps
  quality: QualityMenuProps
  rate: RateMenuProps
  enhance: EnhanceTicketProps
  /** A source change is loading. */
  isSwitching?: boolean
}
