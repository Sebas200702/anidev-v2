/**
 * Public exports for the engine registry service unit.
 *
 * @module domains/player/services/engine-registry
 */
export {
  createEngineRegistry,
  defaultEngineLoaders,
} from './service'
export type { EngineLoader, EngineLoaders, EngineRegistry } from './service'
