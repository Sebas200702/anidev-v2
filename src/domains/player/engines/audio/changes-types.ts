/**
 * Contracts of the music engine's change handler.
 *
 * @module domains/player/engines/audio/changes-types
 */
import type { MusicItem } from '@player/types'
import type { AudioGraph } from './graph'
import type { MusicSelection } from './types'

/** What the changes need from the engine. */
export interface MusicChangesDeps {
  graph: AudioGraph
  getItem: () => MusicItem | undefined
  getRate: () => number
  getActive: () => HTMLMediaElement
  getElement: (mode: 'audio' | 'video') => HTMLMediaElement
  /** Makes `element` the active one. */
  swap: (element: HTMLMediaElement) => void
  /** Silences element events while a source reloads in place. */
  freeze: (isFrozen: boolean) => void
  onChange: () => void
  /** Reports a switch starting or ending, for the loading state. */
  onSwitching: (isSwitching: boolean) => void
}

/** Handle over the viewer's choices for the playing track. */
export interface MusicChanges {
  /** Starts a track: resets the session and loads its options. */
  begin(item: MusicItem): MusicSelection
  /** Settles the track in audio mode after its video could not load. */
  fallBackToAudio(): void
  /** Keeps the session writes of a warm engine aside until `publish`. */
  hold(): void
  /** Applies the held session writes: the engine is now the audible one. */
  publish(): void
  /** Words a failed `mode` load into the session notice. */
  reportFailure(
    signal: AbortSignal,
    mode: 'audio' | 'video',
    url: string
  ): Promise<void>
  /** Applies `next` over the current choice, keeping the position. */
  change(next: Partial<MusicSelection>): Promise<boolean>
  /** Switches version, keeping the resolution when that version has it. */
  changeVersion(version: number): Promise<boolean>
  getNormalize(): boolean
  setNormalize(isEnabled: boolean): void
}
