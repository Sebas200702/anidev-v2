/**
 * Public exports for the pixel scenes.
 *
 * @module shared/components/pixel-scene
 */

export { PIXEL_SCENES } from './constants'
export { default as PixelScene } from './pixel-scene.astro'
export { default as PixelSceneFile } from './pixel-scene-file.astro'
export { SCENE_FILES } from './scene-files'
export type {
  PixelSceneFileProps,
  PixelSceneName,
  PixelSceneProps,
} from './types'
