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
  music: async () => {
    const { createAudioEngine } = await import('@player/engines/audio')
    const { withCast } = await import('@player/cast/engine')
    return withCast(createAudioEngine())
  },
  trailer: async () => {
    const { YouTubeEngine, createBrowserEnvironment } = await import(
      '@player/engines/youtube'
    )
    const { getEmbedScale } = await import('@player/engines/audio-chain/gain')
    const { playerStore } = await import(
      '@player/stores/use-player-store/store'
    )
    const engine = new YouTubeEngine(createBrowserEnvironment(), () =>
      getEmbedScale(playerStore.getState().prefs.audio)
    )
    playerStore.subscribe((state, previous) => {
      if (state.prefs.audio !== previous.prefs.audio) engine.refreshVolume()
    })
    return engine
  },
  manga: async () => {
    const { createMangaEngine } = await import('@player/engines/manga/factory')
    const { bindMangaCast } = await import('@player/cast/engine')
    const engine = createMangaEngine()
    const unbind = bindMangaCast(engine)
    const destroy = engine.destroy.bind(engine)
    // Same instance: the reader reads `reading`, `getPages`... off it.
    engine.destroy = () => {
      unbind()
      destroy()
    }
    return engine
  },
  episode: async () => {
    const { createEpisodeEngine } = await import('@player/engines/episode')
    const { withCast } = await import('@player/cast/engine')
    return withCast(createEpisodeEngine())
  },
}

/** Registry handle returned by {@link createEngineRegistry}. */
export interface EngineRegistry {
  /** Loads (once) and returns the engine of `kind`. */
  get(kind: MediaKind): Promise<MediaEngine>
  /** Creates an extra engine of `kind` outside the cache (crossfade). */
  spawn(kind: MediaKind): Promise<MediaEngine>
  /** Makes `engine` the cached engine of `kind` once it took over. */
  adopt(kind: MediaKind, engine: MediaEngine): void
  /** Destroys the cached engine of `kind` and forgets it (next `get` builds a new one). */
  release(kind: MediaKind): Promise<void>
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
  const load = (kind: MediaKind) => {
    const loader = loaders[kind]
    return loader ? loader() : Promise.reject(unsupportedEngine(kind))
  }
  return {
    spawn: load,
    adopt(kind, engine) {
      cache.set(kind, Promise.resolve(engine))
    },
    get(kind) {
      const cached = cache.get(kind)
      if (cached) return cached
      const pending = load(kind).catch((error: unknown) => {
        cache.delete(kind)
        throw error
      })
      cache.set(kind, pending)
      return pending
    },
    async release(kind) {
      const pending = cache.get(kind)
      cache.delete(kind)
      const [result] = await Promise.allSettled(pending ? [pending] : [])
      if (result?.status === 'fulfilled') result.value.destroy()
    },
    async destroyAll() {
      const engines = await Promise.allSettled(cache.values())
      cache.clear()
      for (const result of engines)
        if (result.status === 'fulfilled') result.value.destroy()
    },
  }
}
