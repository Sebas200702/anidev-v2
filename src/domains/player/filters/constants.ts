/**
 * Constants of the image enhancement pipeline.
 *
 * @module domains/player/filters/constants
 */
import type {
  FilterLevel,
  FilterSettings,
  OutputResolution,
  PresetId,
  UnavailableReason,
  UpscalerId,
} from './types'

/** Everything off: the pipeline is opt-in. */
export const DEFAULT_FILTER_SETTINGS: FilterSettings = {
  enabled: false,
  preset: 'custom',
  upscaler: 'off',
  deblock: 'off',
  denoise: 'off',
  temporalDenoise: false,
  deband: 'off',
  sharpen: 'off',
  output: 'auto',
  autoDisable: false,
  showFrameTime: false,
}

/** 0-1 strength of each level. */
export const LEVEL_STRENGTH: Record<FilterLevel, number> = {
  off: 0,
  soft: 0.35,
  medium: 0.65,
  strong: 1,
}

/** Upscalers with shaders on both backends; the rest stay declared only. */
export const IMPLEMENTED_UPSCALERS: readonly UpscalerId[] = [
  'off',
  'cas',
  'fsr1',
  'anime4k-light',
  'anime4k-quality',
]

/** Upscalers that bring their own restore (denoise) stage. */
export const RESTORING_UPSCALERS: readonly UpscalerId[] = [
  'anime4k-light',
  'anime4k-quality',
]

/** Upscaler fallback order when a preset asks for an unavailable one. */
export const UPSCALER_FALLBACK: readonly UpscalerId[] = [
  'anime4k-quality',
  'anime4k-light',
  'fsr1',
  'cas',
  'off',
]

/** Output height in pixels for each fixed resolution. */
export const OUTPUT_HEIGHTS: Record<
  Exclude<OutputResolution, 'auto'>,
  number
> = { 720: 720, 1080: 1080, 1440: 1440, 2160: 2160 }

/** Largest output side the pipeline renders. */
export const MAX_OUTPUT_WIDTH = 3840

/** FSR 1.0 RCAS: largest negative lobe, `0.25 - 1/16` in AMD's source. */
export const RCAS_LIMIT = (0.25 - 1 / 16).toString()

/** Stops of RCAS sharpness lost between the strongest and weakest level. */
export const RCAS_STOPS_RANGE = 2

/** Frames averaged by the frame-time monitor. */
export const FRAME_WINDOW = 30

/** Share of the frame interval the render may use before it is "slow". */
export const SLOW_FRAME_SHARE = 0.8

/** Consecutive slow windows before auto-disable fires. */
export const SLOW_WINDOWS_TO_DISABLE = 3

/** Frame interval assumed when the source rate is unknown (anime: 24 fps). */
export const DEFAULT_FRAME_INTERVAL_MS = 1000 / 24

/** Rendered still pages kept in memory. */
export const STILL_CACHE_SIZE = 6

/** Values each preset imposes; `custom` imposes nothing. */
export const PRESET_SETTINGS: Record<
  Exclude<PresetId, 'custom'>,
  Pick<
    FilterSettings,
    | 'upscaler'
    | 'deblock'
    | 'denoise'
    | 'temporalDenoise'
    | 'deband'
    | 'sharpen'
    | 'output'
  >
> = {
  saver: {
    upscaler: 'cas',
    deblock: 'off',
    denoise: 'off',
    temporalDenoise: false,
    deband: 'soft',
    sharpen: 'off',
    output: 'auto',
  },
  balanced: {
    upscaler: 'fsr1',
    deblock: 'soft',
    denoise: 'off',
    temporalDenoise: false,
    deband: 'medium',
    sharpen: 'soft',
    output: 1080,
  },
  max: {
    upscaler: 'anime4k-quality',
    deblock: 'medium',
    denoise: 'soft',
    temporalDenoise: false,
    deband: 'medium',
    sharpen: 'soft',
    output: 2160,
  },
}

/** Copy shown next to a disabled option; no GPU API names. */
export const UNAVAILABLE_COPY: Record<UnavailableReason, string> = {
  'unsupported-device': 'Your device does not support this enhancement',
  experimental: 'Experimental, not available yet',
  'coming-soon': 'Coming soon',
  'remote-playback': 'Not available while casting to another screen',
}

/**
 * Largest side, in pixels, of an enhanced manga page: the WebP encoder's own
 * limit, which is also below the texture size of common GPUs.
 */
export const MAX_STILL_SIDE = 16383

/** Pages narrower than this width/height ratio are strips sized by width. */
export const STRIP_ASPECT = 0.5
