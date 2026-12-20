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
  /** Aborts when the engine is destroyed: its changes then write nothing. */
  signal?: AbortSignal
  getItem: () => MusicItem | undefined
  getRate: () => number
  getActive: () => HTMLMediaElement
  getElement: (mode: 'audio' | 'video') => HTMLMediaElement
  /** Makes `element` the active one. */
  swap: (element: HTMLMediaElement) => void
  /** Silences element events while a source reloads; the end lifts it. */
  freeze: (isFrozen: boolean) => void
  onChange: () => void
  /** Reports a switch starting or ending, for the loading state. */
  onSwitching: (isSwitching: boolean) => void
}

/** Handle over the viewer's choices for the playing track. */
export interface MusicChanges {
  /** Starts a track: resets the session and loads its options. */
  begin(item: MusicItem): MusicSelection
  /** Mode the track plays in (or is being moved to once it loads). */
  getMode(): 'audio' | 'video'
  /** `true` while a mode, version or resolution change is loading. */
  isSwitching(): boolean
  /** Writes the buffering flag (held with the rest while the engine is warm). */
  setBuffering(isBuffering: boolean): void
  /** Records the viewer's play or pause made while a change loads. */
  setWantsPlay(isPlaying: boolean): void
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
  /** Whether a video that errored is definitively missing (not transient). */
  isVideoMissing(signal: AbortSignal, url: string): Promise<boolean>
  /** Applies `next` over the current choice, keeping the position. */
  change(next: Partial<MusicSelection>): Promise<boolean>
  /** Switches version, keeping the resolution when that version has it. */
  changeVersion(version: number): Promise<boolean>
  getNormalize(): boolean
  setNormalize(isEnabled: boolean): void
}
