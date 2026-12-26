/**
 * Props of the pixel emblem.
 *
 * @module shared/components/pixel-emblem/types
 */
import type { PIXEL_EMBLEMS } from './constants'

/** Name of an emblem in the sprite. */
export type PixelEmblemName = (typeof PIXEL_EMBLEMS)[number]

/** Props of {@link PixelEmblem}. */
export interface PixelEmblemProps {
  name: PixelEmblemName
  /** Size and placement utilities (default `size-4`). */
  class?: string
}
