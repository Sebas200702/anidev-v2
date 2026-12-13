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
  StillTooLargeError,
} from '@player/filters'
import { enhanceStore, loadCapabilities } from './runtime'
import { reduceStillStatus, type StillEvent } from './still-status'
import { STILL_RETRIES, STILL_TIMEOUT_MS } from './constants'
import { withRetry } from './retry'
import { FallbackError, loadCorsImage, snapshotUrl } from './still-io'

/** Injection points of {@link createStillEnhance}. */
export interface StillEnhanceDeps {
  detect?: () => Promise<FilterCapabilities>
  loadBackend?: (kind: 'webgpu' | 'webgl2') => Promise<FilterBackend | null>
  loadImage?: (url: string) => Promise<HTMLImageElement>
  /** Copies the rendered canvas into something the page can display. */
  snapshot?: (canvas: HTMLCanvasElement) => Promise<string>
  release?: (url: string) => void
  cache?: StillCache<string>
  /** Receives what happens to each page; defaults to the runtime store. */
  report?: (event: StillEvent) => void
  /** Longest one attempt may take, in ms. */
  timeoutMs?: number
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
  const report =
    deps.report ??
    ((event: StillEvent) =>
      enhanceStore.setState((state) => ({
        still: reduceStillStatus(state.still, event),
      })))
  let backend: Promise<FilterBackend | null> | undefined

  const render = async (request: StillRequest): Promise<string | null> => {
    const caps = await detect()
    const settings = resolveSettings(request.settings, caps)
    if (!settings.enabled || !caps.backend)
      throw new FallbackError('unsupported')
    backend ??= loadBackend(caps.backend)
    const ready = await backend
    if (!ready) throw new FallbackError('unsupported')
    try {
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
    } catch (error) {
      if (error instanceof StillTooLargeError)
        throw new FallbackError('too-large')
      throw error
    }
  }

  return {
    async enhance(request) {
      if (!request.settings.enabled) return null
      report({ type: 'pending' })
      try {
        const src = await withRetry(() => render(request), {
          retries: STILL_RETRIES,
          timeoutMs: deps.timeoutMs ?? STILL_TIMEOUT_MS,
          isFinal: (error) => error instanceof FallbackError,
        })
        report(src ? { type: 'ready' } : { type: 'idle' })
        return src
      } catch (error) {
        report({
          type: 'fallback',
          reason: error instanceof FallbackError ? error.reason : 'failed',
        })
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
