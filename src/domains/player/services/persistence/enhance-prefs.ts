/**
 * Validation of the stored image enhancement preferences.
 *
 * @module domains/player/services/persistence/enhance-prefs
 * @remarks Every field falls back to its default on its own, so an older or
 * hand-edited value never turns the pipeline on by accident.
 */
import {
  DEFAULT_FILTER_SETTINGS,
  UPSCALER_TUNING,
} from '@player/filters/constants'
import type {
  FilterSettings,
  NetSize,
  OutputResolution,
  PresetId,
  UpscalerId,
} from '@player/filters/types'

const PRESETS: readonly PresetId[] = [
  'performance',
  'medium',
  'high',
  'ultra',
  'ultra-plus',
  'custom',
]
/** Preset names stored before there were five of them. */
const OLD_PRESETS = new Map<unknown, PresetId>([
  ['saver', 'performance'],
  ['balanced', 'medium'],
  ['max', 'ultra'],
])
/** Strengths stored before they were percentages. */
const OLD_LEVELS = new Map<unknown, number>([
  ['off', 0],
  ['soft', 35],
  ['medium', 65],
  ['strong', 100],
])
const NETS: readonly NetSize[] = ['off', 'light', 'quality']
const UPSCALERS: readonly UpscalerId[] = [
  'off',
  'cas',
  'fsr1',
  'anime4k-light',
  'anime4k-quality',
  'real-cugan',
]
const OUTPUTS: readonly OutputResolution[] = ['auto', 720, 1080, 1440, 2160]

const oneOf = <T>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback

const flag = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback

const percent = (value: unknown, fallback: number): number => {
  const number = OLD_LEVELS.get(value) ?? value
  return typeof number === 'number' && number >= 0 && number <= 100
    ? Math.round(number)
    : fallback
}

/** Builds valid {@link FilterSettings} from any parsed JSON value. */
export const sanitizeEnhance = (input: unknown): FilterSettings => {
  const raw = (
    typeof input === 'object' && input !== null ? input : {}
  ) as Record<string, unknown>
  const base = DEFAULT_FILTER_SETTINGS
  const upscaler = oneOf(raw.upscaler, UPSCALERS, base.upscaler)
  // Older prefs lack these: they get what the upscaler used to imply.
  const implied = UPSCALER_TUNING[upscaler]
  const isOld = raw.lineRestore === undefined
  return {
    enabled: flag(raw.enabled, base.enabled),
    preset: oneOf(
      OLD_PRESETS.get(raw.preset) ?? raw.preset,
      PRESETS,
      base.preset
    ),
    upscaler,
    lineRestore: oneOf(raw.lineRestore, NETS, implied.lineRestore),
    secondRestore: oneOf(raw.secondRestore, NETS, implied.secondRestore),
    secondRestoreHd: flag(raw.secondRestoreHd, base.secondRestoreHd),
    softLines: flag(raw.softLines, base.softLines),
    upscaleTwice: flag(raw.upscaleTwice, implied.upscaleTwice),
    deblock: percent(raw.deblock, base.deblock),
    denoise: percent(raw.denoise, base.denoise),
    temporalDenoise: flag(raw.temporalDenoise, base.temporalDenoise),
    deband: percent(raw.deband, base.deband),
    lineSmooth: percent(raw.lineSmooth, base.lineSmooth),
    sharpen:
      percent(raw.sharpen, base.sharpen) || (isOld ? implied.sharpen : 0),
    output: oneOf(raw.output, OUTPUTS, base.output),
    autoDisable: flag(raw.autoDisable, base.autoDisable),
    showFrameTime: flag(raw.showFrameTime, base.showFrameTime),
  }
}
