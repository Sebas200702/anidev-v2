/**
 * Props of the pixel scene.
 *
 * @module shared/components/pixel-scene/types
 */
import type { PIXEL_SCENES } from './constants'

/** Name of a pixel scene. */
export type PixelSceneName = keyof typeof PIXEL_SCENES

/** Props of {@link PixelScene}. */
export interface PixelSceneProps {
  name: PixelSceneName
  /** Width and placement utilities of the wrapper. */
  class?: string
}
