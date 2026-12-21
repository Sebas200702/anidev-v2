/**
 * Frame source helpers shared by both backends.
 *
 * @module domains/player/filters/source/util
 */
import type { FilterSource, OutputSize } from '@player/filters/types'

const HAVE_CURRENT_DATA = 2

/**
 * Whether the video can be read now.
 *
 * @remarks A new source reports its size (`loadedmetadata`) before its first
 * frame is decoded; copying it to the GPU then throws.
 */
export const hasPicture = (video: HTMLVideoElement): boolean =>
  video.readyState >= HAVE_CURRENT_DATA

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
