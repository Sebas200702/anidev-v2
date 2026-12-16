/**
 * Frame source helpers shared by both backends.
 *
 * @module domains/player/filters/source/util
 */
import type { FilterSource, OutputSize } from '../types'

/** Intrinsic pixel size of a frame source; `0x0` until it has data. */
export function sourceSize(source: FilterSource): OutputSize {
  if ('videoWidth' in source) {
    return { width: source.videoWidth, height: source.videoHeight }
  }
  if ('naturalWidth' in source) {
    return { width: source.naturalWidth, height: source.naturalHeight }
  }
  return { width: source.width, height: source.height }
}
