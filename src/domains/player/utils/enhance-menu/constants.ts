/**
 * Labels of the MEJORA menu, in Spanish and free of graphics API names.
 *
 * @module domains/player/utils/enhance-menu/constants
 */
import type { PresetId, UpscalerId } from '@player/filters/types'

/** Preset names. */
export const PRESET_LABELS: Record<PresetId, string> = {
  saver: 'Ahorro',
  balanced: 'Equilibrado',
  max: 'Máxima calidad',
  custom: 'Personalizado',
}

/** Full names of the upscalers. */
export const UPSCALER_LABELS: Record<UpscalerId, string> = {
  off: 'Off',
  cas: 'CAS',
  fsr1: 'FSR 1.0',
  'anime4k-light': 'Anime4K · Ligero',
  'anime4k-quality': 'Anime4K · Calidad',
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
export const MENU_PRESETS = ['saver', 'balanced', 'max'] as const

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
export const CHECKING_COPY = 'Comprobando tu dispositivo…'
