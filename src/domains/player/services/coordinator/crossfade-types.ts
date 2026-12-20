/**
 * Collaborator and result shapes of the crossfader.
 *
 * @module domains/player/services/coordinator/crossfade-types
 */
import type { EngineRegistry } from '@player/services/engine-registry'
import type { MediaEngine } from '@player/types'

/** Collaborators of {@link createCrossfader}. */
export interface CrossfaderDeps {
  registry: EngineRegistry
  getSurface: () => HTMLElement | null
  /** Output volume the incoming engine fades up to, 0-1. */
  getVolume: () => number
}

/** The engine that is taking over, already playing. */
export interface Incoming {
  uid: string
  engine: MediaEngine
  /** How long the outgoing engine lives on; defaults to the crossfade preference. */
  overlapSeconds?: number
}

/** Engines that load ahead without owning shared UI state (music). */
export interface Warmable {
  hold?(): void
  publish?(): void
}
