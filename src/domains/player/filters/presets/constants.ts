/**
 * What each preset turns on, from the cheapest to the most demanding.
 *
 * @module domains/player/filters/presets/constants
 * @remarks Chosen with `scripts/bench-player-filters.mjs`; the numbers are in
 * `docs/research/player-upscalers.md`.
 */
import type { FilterTuning, PresetId, UpscalerId } from '@player/filters/types'

const LIGHT: FilterTuning = {
  upscaler: 'fsr1',
  lineRestore: 'light',
  secondRestore: 'off',
  secondRestoreHd: false,
  softLines: false,
  upscaleTwice: false,
  deblock: 0,
  denoise: 0,
  temporalDenoise: false,
  deband: 35,
  lineSmooth: 0,
  sharpen: 35,
  output: 1080,
}

const MEDIUM: FilterTuning = {
  ...LIGHT,
  upscaler: 'anime4k-light',
  denoise: 35,
  deband: 65,
  lineSmooth: 65,
  sharpen: 0,
}

const HIGH: FilterTuning = {
  ...MEDIUM,
  upscaler: 'anime4k-quality',
  lineRestore: 'quality',
  output: 1440,
}

const ULTRA: FilterTuning = {
  ...HIGH,
  secondRestore: 'light',
  lineSmooth: 100,
  output: 2160,
}

/** Values each preset imposes; `custom` imposes nothing. */
export const PRESET_SETTINGS: Record<
  Exclude<PresetId, 'custom'>,
  FilterTuning
> = {
  performance: LIGHT,
  medium: MEDIUM,
  high: HIGH,
  ultra: ULTRA,
  'ultra-plus': { ...ULTRA, secondRestore: 'quality', upscaleTwice: true },
}

/**
 * Companions each upscaler needs to look right: FSR and CAS only sharpen what
 * is there, and the Anime4K upscale expects restored lines.
 */
export const UPSCALER_TUNING: Record<
  UpscalerId,
  Pick<
    FilterTuning,
    'lineRestore' | 'secondRestore' | 'upscaleTwice' | 'sharpen'
  >
> = {
  off: base('off', 0),
  cas: base('off', 35),
  fsr1: base('light', 35),
  'anime4k-light': base('light', 0),
  'anime4k-quality': { ...base('quality', 0), secondRestore: 'light' },
  'real-cugan': base('off', 0),
}

function base(lineRestore: FilterTuning['lineRestore'], sharpen: number) {
  return {
    lineRestore,
    secondRestore: 'off' as FilterTuning['secondRestore'],
    upscaleTwice: false,
    sharpen,
  }
}
