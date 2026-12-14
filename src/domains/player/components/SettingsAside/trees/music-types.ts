/**
 * Inputs of the music settings tree: the music session, the listening
 * preferences and the extras, with their actions.
 *
 * @module domains/player/components/SettingsAside/trees/music-types
 */
import type { LyricsStyle } from '@player/services/lyrics'
import type { LayerOption } from '@player/utils/lyric-timing'
import type { SleepChoice, SleepMode } from '@player/utils/sleep-timer'

/** The lyrics level: languages, word sync and offset (audio mode). */
export interface LyricsSettingsInput {
  options: LayerOption[]
  layers: string[]
  sync: 'auto' | 'line'
  offsetMs: number
  /** Offset only applies to timed lyrics. */
  isSynced: boolean
  onToggleLayer: (layer: string) => void
  onSync: (sync: 'auto' | 'line') => void
  onOffset: (offsetMs: number) => void
  style: LyricsStyle
  onStyle: (change: Partial<LyricsStyle>) => void
  onStyleReset: () => void
}

export interface MusicSettingsInput {
  mode: 'audio' | 'video'
  /** Mode being switched to, chosen at once. */
  pendingMode?: 'audio' | 'video'
  hasVideo: boolean
  versions: number[]
  version?: number
  resolutions: string[]
  resolution?: string
  crossfadeSeconds: number
  isNormalized: boolean
  sleep?: SleepMode
  /** `Off`, a countdown or the end-of-track wording. */
  sleepLabel: string
  loopStep: 'off' | 'a' | 'on'
  /** Audio mode with a track: the lyrics level. */
  lyrics?: LyricsSettingsInput
  onMode: (mode: 'audio' | 'video') => void
  onVersion: (version: number) => void
  onResolution: (resolution: string) => void
  onCrossfade: (seconds: number) => void
  onToggleNormalize: () => void
  onSleep: (choice: SleepChoice) => void
  onCancelSleep: () => void
  onMarkLoop: () => void
  onClearLoop: () => void
}
