/**
 * User-facing settings of the image enhancement pipeline.
 *
 * @module domains/player/filters/types/settings
 */

/** Strength of a filter in percent; 0 turns it off. */
export type FilterStrength = number

/** Size of an Anime4K network: `light` is about half the cost of `quality`. */
export type NetSize = 'off' | 'light' | 'quality'

/** Upscaler choices. `real-cugan` is declared but experimental. */
export type UpscalerId =
  | 'off'
  | 'cas'
  | 'fsr1'
  | 'anime4k-light'
  | 'anime4k-quality'
  | 'real-cugan'

/** Output resolution choices; a number is the output height in pixels. */
export type OutputResolution = 'auto' | 720 | 1080 | 1440 | 2160

/** Preset names; `custom` means the user tuned the options by hand. */
export type PresetId =
  | 'performance'
  | 'medium'
  | 'high'
  | 'ultra'
  | 'ultra-plus'
  | 'custom'

/** Everything the user can configure. Off by default. */
export interface FilterSettings {
  /** Master switch; nothing runs while `false`. */
  enabled: boolean
  preset: PresetId
  upscaler: UpscalerId
  /** Network that redraws the lines before the upscale. */
  lineRestore: NetSize
  /** Network that redraws them again at twice the size. */
  secondRestore: NetSize
  /** Runs the second restore on HD sources too, not only on SD ones. */
  secondRestoreHd: boolean
  /** Redraws the lines softer: almost no halos, less sharpness. */
  softLines: boolean
  /** Doubles the size twice when the output is far above the source. */
  upscaleTwice: boolean
  deblock: FilterStrength
  denoise: FilterStrength
  /** Needs frame history; warns about ghosting in the UI. */
  temporalDenoise: boolean
  deband: FilterStrength
  /** Smooths stair steps and wobbles along the lines. */
  lineSmooth: FilterStrength
  sharpen: FilterStrength
  output: OutputResolution
  /** The user allows the pipeline to turn itself off when it is too slow. */
  autoDisable: boolean
  showFrameTime: boolean
}

/** What a preset decides and the viewer can tune by hand. */
export type FilterTuning = Omit<
  FilterSettings,
  'enabled' | 'preset' | 'autoDisable' | 'showFrameTime'
>
