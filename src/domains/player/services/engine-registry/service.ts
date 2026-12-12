/**
 * Lazy engine registry: media kind to engine, loaded through `import()`.
 *
 * @module domains/player/services/engine-registry/service
 * @remarks
 * The shell stays small because every engine (and its dependencies) is a
 * separate chunk fetched only when an item of that kind is activated.
 */
import { unsupportedEngine } from '@player/errors'
import type { MediaEngine, MediaKind } from '@player/types'

/** Resolves a live engine instance. */
export type EngineLoader = () => Promise<MediaEngine>

/** One loader per supported kind; missing kinds are unsupported. */
export type EngineLoaders = Partial<Record<MediaKind, EngineLoader>>

/** Engines available in this build. */
export const defaultEngineLoaders: EngineLoaders = {
  music: async () =>
    (await import('@player/engines/audio')).createAudioEngine(),
  trailer: async () => {
    const { YouTubeEngine, createBrowserEnvironment } = await import(
      '@player/engines/youtube'
    )
    return new YouTubeEngine(createBrowserEnvironment())
  },
}

/** Registry handle returned by {@link createEngineRegistry}. */
export interface EngineRegistry {
  /** Loads (once) and returns the engine of `kind`. */
  get(kind: MediaKind): Promise<MediaEngine>
  /** Destroys every loaded engine. */
  destroyAll(): Promise<void>
}

/**
 * Creates a registry that caches one engine per kind.
 *
 * @param loaders - Kind to loader map (defaults to the built-in engines)
 */
export const createEngineRegistry = (
  loaders: EngineLoaders = defaultEngineLoaders
): EngineRegistry => {
  const cache = new Map<MediaKind, Promise<MediaEngine>>()
  return {
    get(kind) {
      const cached = cache.get(kind)
      if (cached) return cached
      const loader = loaders[kind]
      if (!loader) return Promise.reject(unsupportedEngine(kind))
      const pending = loader().catch((error: unknown) => {
        cache.delete(kind)
        throw error
      })
      cache.set(kind, pending)
      return pending
    },
    async destroyAll() {
      const engines = await Promise.allSettled([...cache.values()])
      cache.clear()
      for (const result of engines)
        if (result.status === 'fulfilled') result.value.destroy()
    },
  }
}
