/**
 * Constants of the Anime4K shader port.
 *
 * @module domains/player/filters/anime4k/constants
 */

/** Passes backed by the original Anime4K CNN shaders. */
export const ANIME4K_PASS_IDS = [
  'anime4k-restore-s',
  'anime4k-upscale-s',
  'anime4k-restore-m',
  'anime4k-upscale-m',
  'anime4k-restore-soft-s',
  'anime4k-restore-soft-m',
] as const

/** Where the vendored shaders come from; keep in sync with `vendor/`. */
export const ANIME4K_SOURCE = {
  repository: 'https://github.com/bloc97/Anime4K',
  tag: 'v4.0.1',
  commit: '4029bf701ecaa15f163cdc49cffe5501c1acf410',
  licence: 'MIT',
  copyright: 'Copyright (c) 2019-2021 bloc97',
  files: {
    'anime4k-restore-s': 'glsl/Restore/Anime4K_Restore_CNN_S.glsl',
    'anime4k-upscale-s': 'glsl/Upscale/Anime4K_Upscale_CNN_x2_S.glsl',
    'anime4k-restore-m': 'glsl/Restore/Anime4K_Restore_CNN_M.glsl',
    'anime4k-upscale-m': 'glsl/Upscale/Anime4K_Upscale_CNN_x2_M.glsl',
    'anime4k-restore-soft-s': 'glsl/Restore/Anime4K_Restore_CNN_Soft_S.glsl',
    'anime4k-restore-soft-m': 'glsl/Restore/Anime4K_Restore_CNN_Soft_M.glsl',
  },
} as const

/**
 * The upscale shaders only run when the output is more than this many times
 * the source in both axes (their `//!WHEN` condition).
 */
export const UPSCALE_MIN_RATIO = 1.2
