/**
 * Shape of the audio chain.
 *
 * @module domains/player/engines/audio-chain/types
 */
import type { AudioKind, AudioPrefs } from '@player/types'
import type { NormalizedKind } from '@player/utils/loudness'

/** Creates the context; injected in tests. */
export type ContextFactory = () => AudioContext

/** The volume of one element that went through the chain. */
export interface ElementRoute {
  /** Volume of the element, 0-1 (the chain applies the rest). */
  setVolume(value: number): void
  /**
   * Names what the element plays (song id, or MAL id of the anime) so its
   * level is evened out with everything else.
   */
  normalize(id: number): void
}

/** One context, one processing chain, shared by everything that plays. */
export interface AudioChain {
  /** The context, created on first use. */
  getContext(): AudioContext
  /** Where the audio of a kind enters the chain. */
  input(kind: AudioKind): AudioNode
  /**
   * Sends `element` through the chain, once. `undefined` when it cannot
   * (source of another origin, no gesture yet, no Web Audio): the element
   * then plays on its own.
   */
  route(
    element: HTMLMediaElement,
    kind: NormalizedKind
  ): Promise<ElementRoute | undefined>
  /** Sets every node from the preferences, now and once the context exists. */
  apply(audio: AudioPrefs): void
  /** Drops what was connected to the chain and closes the context. */
  close(): void
}
