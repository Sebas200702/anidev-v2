/**
 * Output-size math: aspect kept, DPR aware, clamped to the source for Auto.
 *
 * @module domains/player/filters/output-size/util
 */
import { MAX_OUTPUT_WIDTH, OUTPUT_HEIGHTS } from '@player/filters/constants'
import type { OutputResolution, OutputSize } from '@player/filters/types'

/** Inputs of `computeOutputSize`; container in CSS pixels, source in pixels. */
export interface OutputSizeInput {
  source: { width: number; height: number }
  container: { width: number; height: number }
  dpr: number
  output: OutputResolution
  /** `false` when no upscaler runs: Auto then never exceeds the source. */
  upscale: boolean
}

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2)

/**
 * Computes the canvas size in device pixels.
 *
 * @remarks A fixed resolution is a ceiling: pixels the box cannot show would
 * cost GPU time and then be scaled away by the browser.
 */
export function computeOutputSize(input: OutputSizeInput): OutputSize {
  const { source, container, output } = input
  const aspect =
    source.width > 0 && source.height > 0
      ? source.width / source.height
      : 16 / 9
  const dpr = input.dpr > 0 ? input.dpr : 1
  const fixed = output === 'auto' ? null : OUTPUT_HEIGHTS[output]
  let width = container.width * dpr
  let height = container.height * dpr
  if (width <= 0 || height <= 0) {
    width = fixed ? fixed * aspect : source.width
    height = fixed ?? source.height
  }
  if (width / height > aspect) width = height * aspect
  else height = width / aspect
  if (fixed && height > fixed) {
    height = fixed
    width = height * aspect
  }
  if (!fixed && !input.upscale && source.width > 0 && width > source.width) {
    width = source.width
    height = source.height
  }
  if (width > MAX_OUTPUT_WIDTH) {
    width = MAX_OUTPUT_WIDTH
    height = width / aspect
  }
  return { width: even(width), height: even(height) }
}
