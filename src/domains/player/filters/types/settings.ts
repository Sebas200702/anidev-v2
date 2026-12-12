/**
 * User-facing settings of the image enhancement pipeline.
 *
 * @module domains/player/filters/types/settings
 */

/** Strength steps shared by the cleanup and sharpen options. */
export type FilterLevel = 'off' | 'soft' | 'medium' | 'strong'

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
export type PresetId = 'saver' | 'balanced' | 'max' | 'custom'

/** Everything the user can configure. Off by default. */
export interface FilterSettings {
  /** Master switch; nothing runs while `false`. */
  enabled: boolean
  preset: PresetId
  upscaler: UpscalerId
  deblock: FilterLevel
  denoise: FilterLevel
  /** Needs frame history; warns about ghosting in the UI. */
  temporalDenoise: boolean
  deband: FilterLevel
  sharpen: FilterLevel
  output: OutputResolution
  /** The user allows the pipeline to turn itself off when it is too slow. */
  autoDisable: boolean
  showFrameTime: boolean
}
