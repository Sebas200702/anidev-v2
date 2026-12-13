/**
 * Types of the music engine.
 *
 * @module domains/player/engines/audio/types
 */
import type { MediaEngine, MusicItem } from '@player/types'
import type { MusicControls } from './session'

/** Music engine: the generic contract plus the audio/video controls. */
export interface MusicEngine extends MediaEngine<MusicItem>, MusicControls {}

/** What the viewer chose for the track in the dock. */
export interface MusicSelection {
  mode: 'audio' | 'video'
  version?: number
  resolution?: string
}
