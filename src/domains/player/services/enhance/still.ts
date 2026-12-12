/**
 * Manga pages through the enhancement pipeline, one render per page.
 *
 * @module domains/player/services/enhance/still
 * @remarks
 * Reuses `enhanceStill` and its per-page cache. The backend starts with the
 * first page and is kept until `dispose`; a failure or an unsupported device
 * resolves to `null`, which makes the reader show the original image.
 */
import {
  createBackend,
  createStillCache,
  enhanceStill,
  type FilterBackend,
  type FilterCapabilities,
  type FilterSettings,
  resolveSettings,
  type StillCache,
} from '@player/filters'
import { loadCapabilities } from './runtime'

/** Injection points of {@link createStillEnhance}. */
export interface StillEnhanceDeps {
  detect?: () => Promise<FilterCapabilities>
  loadBackend?: (kind: 'webgpu' | 'webgl2') => Promise<FilterBackend | null>
  snapshot?: (canvas: HTMLCanvasElement) => Promise<ImageBitmap>
  cache?: StillCache<ImageBitmap>
}

/** One page to enhance. */
export interface StillRequest {
  image: HTMLImageElement
  /** Stable id of the page, for example chapter id plus index. */
  pageKey: string
  settings: FilterSettings
  container: { width: number; height: number }
  dpr: number
}

/** Controls returned by {@link createStillEnhance}. */
export interface StillEnhance {
  /** The enhanced page, or `null` when the original must be shown. */
  enhance(request: StillRequest): Promise<ImageBitmap | null>
  /** Drops cached pages (settings changed or chapter closed). */
  clear(): void
  dispose(): void
}

/** Creates the still-image enhancer of one reader. */
export function createStillEnhance(deps: StillEnhanceDeps = {}): StillEnhance {
  const detect = deps.detect ?? (() => loadCapabilities())
  const loadBackend =
    deps.loadBackend ?? ((kind: 'webgpu' | 'webgl2') => createBackend(kind))
  const snapshot = deps.snapshot ?? ((canvas) => createImageBitmap(canvas))
  const cache =
    deps.cache ??
    createStillCache<ImageBitmap>(undefined, (bitmap) => bitmap.close())
  let backend: Promise<FilterBackend | null> | undefined

  return {
    async enhance(request) {
      if (!request.settings.enabled) return null
      try {
        const caps = await detect()
        const settings = resolveSettings(request.settings, caps)
        if (!settings.enabled || !caps.backend) return null
        backend ??= loadBackend(caps.backend)
        const ready = await backend
        if (!ready) return null
        return await enhanceStill({
          backend: ready,
          image: request.image,
          pageKey: request.pageKey,
          settings,
          cache,
          snapshot,
          container: request.container,
          dpr: request.dpr,
        })
      } catch {
        return null
      }
    },
    clear: () => cache.clear(),
    dispose() {
      cache.clear()
      void backend?.then((ready) => ready?.dispose())
      backend = undefined
    },
  }
}
