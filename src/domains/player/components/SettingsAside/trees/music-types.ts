/**
 * Inputs of the music settings tree: the music session, the listening
 * preferences and the extras, with their actions.
 *
 * @module domains/player/components/SettingsAside/trees/music-types
 */
import type { SleepChoice, SleepMode } from '@player/utils/sleep-timer'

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
