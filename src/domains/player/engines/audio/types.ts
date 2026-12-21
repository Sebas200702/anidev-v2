/**
 * Types of the music engine.
 *
 * @module domains/player/engines/audio/types
 */
import type { MediaEngine, MusicItem } from '@player/types'
import type { MusicControls } from './session'

/** Music engine: the generic contract plus the audio/video controls. */
export interface MusicEngine
  extends MediaEngine<MusicItem>,
    MusicControls,
    WarmableEngine {}

/**
 * A warm engine is loaded ahead of its turn (gapless, crossfade): it must not
 * touch the shared music session or controls until it becomes the audible one.
 */
export interface WarmableEngine {
  /** Call before `load`: session and controls stay untouched. */
  hold(): void
  /** The engine is audible now: publishes its session and controls. */
  publish(): void
}

/** What the viewer chose for the track in the dock. */
export interface MusicSelection {
  mode: 'audio' | 'video'
  version?: number
  resolution?: string
}
