/**
 * Output size of an enhanced manga page.
 *
 * @module domains/player/filters/output-size/still
 * @remarks
 * A fixed preset `N` is the pixel height of a normal page. A strip (webtoon,
 * aspect under {@link STRIP_ASPECT}) would shrink to a sliver at that height,
 * so `N` is half its width instead. An enhanced page is never smaller than
 * its source, `auto` fits the box in device pixels, and the scale shrinks to
 * {@link MAX_STILL_SIDE}; `null` means not even the source fits.
 */
import {
  MAX_OUTPUT_WIDTH,
  MAX_STILL_SIDE,
  OUTPUT_HEIGHTS,
  STRIP_ASPECT,
} from '@player/filters/constants'
import type { OutputResolution, OutputSize } from '@player/filters/types'

/** Inputs of {@link planStillOutput}; container in CSS px, source in px. */
export interface StillOutputInput {
  source: { width: number; height: number }
  container: { width: number; height: number }
  dpr: number
  output: OutputResolution
  /** Largest output side; the WebP limit by default. */
  maxSide?: number
}

const px = (value: number) => Math.max(1, Math.round(value))

const wantedScale = (input: StillOutputInput): number => {
  const { source, container, output } = input
  if (output === 'auto') {
    const dpr = input.dpr > 0 ? input.dpr : 1
    return Math.min(
      (container.width * dpr) / source.width,
      (container.height * dpr) / source.height
    )
  }
  const height = OUTPUT_HEIGHTS[output]
  return source.width / source.height < STRIP_ASPECT
    ? (height * STRIP_ASPECT) / source.width
    : height / source.height
}

/**
 * @returns The canvas size, or `null` when the page is too large to render
 */
export function planStillOutput(input: StillOutputInput): OutputSize | null {
  const { source } = input
  if (source.width <= 0 || source.height <= 0) return null
  const maxSide = input.maxSide ?? MAX_STILL_SIDE
  const largest = Math.max(source.width, source.height)
  if (largest > maxSide || source.width > MAX_OUTPUT_WIDTH) return null
  const limit = Math.min(maxSide / largest, MAX_OUTPUT_WIDTH / source.width)
  const scale = Math.min(Math.max(1, wantedScale(input)), limit)
  return {
    width: px(source.width * scale),
    height: px(source.height * scale),
  }
}
