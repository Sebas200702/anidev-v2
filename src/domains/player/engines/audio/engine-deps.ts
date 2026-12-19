/**
 * Injection points of the music engine.
 *
 * @module domains/player/engines/audio/engine-deps
 */
import type { ContextFactory } from '@player/engines/audio-chain/types'
import type { ElementFactories } from './elements'

/** Injection points, replaced by fakes in tests. */
export interface AudioEngineDeps extends ElementFactories {
  createContext?: ContextFactory
  storage?: Pick<Storage, 'getItem' | 'setItem'>
}
