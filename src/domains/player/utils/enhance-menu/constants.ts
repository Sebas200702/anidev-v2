/**
 * Labels of the ENHANCE menu, in English and free of graphics API names.
 *
 * @module domains/player/utils/enhance-menu/constants
 */
import type { PresetId, UpscalerId } from '@player/filters/types'

/** Preset names. */
export const PRESET_LABELS: Record<PresetId, string> = {
  performance: 'Performance',
  medium: 'Medium',
  high: 'High quality',
  ultra: 'Ultra quality',
  'ultra-plus': 'Ultra+ quality',
  custom: 'Custom',
}

/** Who each preset is for. */
export const PRESET_HINTS: Record<Exclude<PresetId, 'custom'>, string> = {
  performance: 'Lightest. Laptops on battery and phones.',
  medium: 'Cleaner, smoother lines. Most computers.',
  high: 'Finer lines and detail. Good integrated graphics.',
  ultra: 'Also redraws the lines of old SD anime twice.',
  'ultra-plus': 'Everything on. For RTX-class graphics cards.',
}

/** Full names of the upscalers. */
export const UPSCALER_LABELS: Record<UpscalerId, string> = {
  off: 'Off',
  cas: 'CAS',
  fsr1: 'FSR 1.0',
  'anime4k-light': 'Anime4K · Light',
  'anime4k-quality': 'Anime4K · Quality',
  'real-cugan': 'Real-CUGAN',
}

/** Short names shown in the ticket value. */
export const UPSCALER_SHORT: Record<UpscalerId, string> = {
  off: 'Off',
  cas: 'CAS',
  fsr1: 'FSR',
  'anime4k-light': 'Anime4K',
  'anime4k-quality': 'Anime4K',
  'real-cugan': 'Cugan',
}

/** Presets listed in the menu, in order. */
export const MENU_PRESETS = [
  'performance',
  'medium',
  'high',
  'ultra',
  'ultra-plus',
] as const

/** Filters listed in the menu, in order. */
export const MENU_FILTERS: readonly UpscalerId[] = [
  'anime4k-light',
  'anime4k-quality',
  'cas',
  'fsr1',
]

/** Sources under this height get the "you can improve it" hint. */
export const LOW_RES_HEIGHT = 1080

/** Reason shown before the device has been checked. */
export const CHECKING_COPY = 'Checking your device…'
