/**
 * Still-image mode: enhance a manga page once and cache the result.
 *
 * @module domains/player/filters/still/service
 */
import { planStillOutput } from '@player/filters/output-size'
import { buildPasses, passesKey } from '@player/filters/pipeline'
import { sourceSize } from '@player/filters/source'
import type { StillCache } from '@player/filters/still-cache'
import type { FilterBackend, FilterSettings } from '@player/filters/types'

/** Inputs of `enhanceStill`. */
export interface StillInput<T> {
  backend: FilterBackend
  image: HTMLImageElement | ImageBitmap
  /** Stable id of the page, for example its index plus chapter id. */
  pageKey: string
  settings: FilterSettings
  cache: StillCache<T>
  /** Copies the canvas right after rendering, for example `createImageBitmap`. */
  snapshot: (canvas: HTMLCanvasElement) => Promise<T>
  container: { width: number; height: number }
  dpr: number
}

/** The page cannot be rendered within the largest allowed side. */
export class StillTooLargeError extends Error {
  constructor() {
    super('page too large to enhance')
    this.name = 'StillTooLargeError'
  }
}

/**
 * Runs the passes once for the page and caches the snapshot.
 *
 * @returns The enhanced image, or `null` when no pass is enabled (the caller
 * shows the original).
 * @throws {StillTooLargeError} When the page exceeds the largest render side
 */
export async function enhanceStill<T>(input: StillInput<T>): Promise<T | null> {
  const { backend, image, settings, cache } = input
  const passes = buildPasses(settings)
  if (passes.length === 0) return null
  const size = planStillOutput({
    source: sourceSize(image),
    container: input.container,
    dpr: input.dpr,
    output: settings.output,
  })
  if (!size) throw new StillTooLargeError()
  const key = passesKey(passes, size)
  const hit = cache.get(input.pageKey, key)
  if (hit !== undefined) return hit
  await backend.prepare?.(passes)
  backend.configure(passes, size)
  backend.render(image)
  const result = await input.snapshot(backend.canvas)
  cache.set(input.pageKey, key, result)
  return result
}
