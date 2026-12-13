/**
 * Manga pages through the enhancement pipeline, one render per page.
 *
 * @module domains/player/services/enhance/still
 * @remarks
 * Reuses `enhanceStill` and its per-page cache. The page is loaded again
 * with CORS on, because a picture without it cannot be read by the graphics
 * card; when that or anything else fails the result is `null` and the reader
 * keeps the original image. The backend starts with the first page and stays
 * until `dispose`. Results are object URLs, so the reader keeps its plain
 * `<img>`.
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
  loadImage?: (url: string) => Promise<HTMLImageElement>
  /** Copies the rendered canvas into something the page can display. */
  snapshot?: (canvas: HTMLCanvasElement) => Promise<string>
  release?: (url: string) => void
  cache?: StillCache<string>
}

/** One page to enhance. */
export interface StillRequest {
  /** Page image URL; also the cache key of the page. */
  url: string
  settings: FilterSettings
  container: { width: number; height: number }
  dpr: number
}

/** Controls returned by {@link createStillEnhance}. */
export interface StillEnhance {
  /** URL of the enhanced page, or `null` when the original must be shown. */
  enhance(request: StillRequest): Promise<string | null>
  /** Drops cached pages. */
  clear(): void
  dispose(): void
}

const loadCorsImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('page image failed'))
    image.src = url
  })

const snapshotUrl = (canvas: HTMLCanvasElement): Promise<string> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('empty')),
      'image/webp',
      0.95
    )
  )

/** Creates the still-image enhancer of one reader. */
export function createStillEnhance(deps: StillEnhanceDeps = {}): StillEnhance {
  const detect = deps.detect ?? (() => loadCapabilities())
  const loadBackend =
    deps.loadBackend ?? ((kind: 'webgpu' | 'webgl2') => createBackend(kind))
  const loadImage = deps.loadImage ?? loadCorsImage
  const snapshot = deps.snapshot ?? snapshotUrl
  const cache =
    deps.cache ??
    createStillCache<string>(undefined, deps.release ?? URL.revokeObjectURL)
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
          image: await loadImage(request.url),
          pageKey: request.url,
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

let shared: StillEnhance | undefined

/** The reader's single enhancer, created on first use. */
export const getStillEnhance = (): StillEnhance => {
  shared ??= createStillEnhance()
  return shared
}
