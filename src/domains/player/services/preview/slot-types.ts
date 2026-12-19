/**
 * Types of the preview slot.
 *
 * @module domains/player/services/preview/slot-types
 */
import type { AudioChain } from '@player/engines/audio-chain/types'
import type { playbackControls } from '@player/services/coordinator'
import type { playerStore as defaultPlayerStore } from '@player/stores/use-player-store/store'
import type { StoreApi } from 'zustand/vanilla'
import type { PreviewSource, PreviewState } from './types'

/** Collaborators of {@link createPreviewSlot}; defaults are the singletons. */
export interface PreviewDeps {
  store?: StoreApi<PreviewState>
  createAudio?: () => HTMLAudioElement
  chain?: AudioChain
  logPlay?: (musicId: number) => void
  controls?: Pick<typeof playbackControls, 'play' | 'pause'>
  playerStore?: typeof defaultPlayerStore
}

/**
 * Running preview slot: a short try-before-play that is not part of the queue.
 *
 * A preview (30 s at most) plays a window of the track's own audio (the
 * card's `audioUrl`) through its own audio element, never through an engine,
 * the queue or the mini-player. The window starts at 30% of tracks longer
 * than 40 s, otherwise at 0 (`computePreviewStart`). `prime` buffers the
 * audio ahead of `start` (card hover, focus or touch, button press), and `start`
 * calls `play()` synchronously on it, so the start is instant. If the main
 * player was playing it is paused while the preview runs and resumed when the
 * preview ends or is stopped. If the viewer starts the main player meanwhile
 * the preview steps aside and nothing is resumed. Each start is reported with
 * `source: 'preview'`.
 */
export interface PreviewSlot {
  /** Buffers the audio of `musicId` so a following `start` is instant. */
  prime(musicId: number, source?: PreviewSource): void
  /** Drops the audio buffered for `musicId` (its card left the viewport). */
  release(musicId: number): void
  /**
   * Starts the preview of `musicId`, replacing any other one. `play()` runs
   * synchronously, inside the caller's user gesture; the promise settles when
   * the audio started or failed.
   */
  start(musicId: number, source?: PreviewSource): Promise<void>
  /** Ends the preview and resumes the main player if it paused it. */
  stop(): void
  /** Ends the preview without resuming: a real track is about to play. */
  dismiss(): void
}
