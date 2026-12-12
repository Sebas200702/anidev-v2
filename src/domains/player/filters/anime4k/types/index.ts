/**
 * Types of the Anime4K shader port (mpv hook metadata and pass graph).
 *
 * @module domains/player/filters/anime4k/types
 */

/** Pixel size of a texture. */
export interface TextureSize {
  width: number
  height: number
}

/** One `//!HOOK` block of an mpv user shader. */
export interface HookPass {
  desc: string
  /** Textures the pass reads, in `//!BIND` order. */
  binds: string[]
  /** Name the result is stored under (`MAIN` replaces the image). */
  save: string
  /** RPN size expressions, for example `conv2d_tf.w 2 *`. */
  width: string
  height: string
  /** RPN condition from `//!WHEN`, or `null` when the pass always runs. */
  when: string | null
  /** GLSL text after the metadata: `#define`s and `vec4 hook()`. */
  body: string
}

/** A texture of the pass graph; id 0 is the input image. */
export interface GraphTexture extends TextureSize {
  id: number
}

/** One draw of the graph. */
export interface GraphStep {
  hook: HookPass
  /** Texture id behind each bind name. */
  inputs: { name: string; texture: number }[]
  output: number
  width: number
  height: number
}

/** Resolved pass graph of one shader file for one input and output size. */
export interface Anime4kGraph {
  textures: GraphTexture[]
  steps: GraphStep[]
  /** Texture id the last step writes; the caller owns it. */
  final: number
}
