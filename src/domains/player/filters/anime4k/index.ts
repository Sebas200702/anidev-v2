/**
 * Port of the Anime4K CNN shaders (mpv hooks to GLSL / WGSL pass graphs).
 *
 * @module domains/player/filters/anime4k
 */
export {
  ANIME4K_PASS_IDS,
  ANIME4K_SOURCE,
  UPSCALE_MIN_RATIO,
} from './constants'
export { buildGraph } from './graph'
export { hookToGlsl, samplerName } from './glsl'
export { evalExpression, parseHooks } from './parse'
export { type Anime4kPassId, isAnime4kPass, loadHooks } from './source'
export type * from './types'
export { hookToWgsl, textureName } from './wgsl'
