/**
 * Validation of the stored image enhancement preferences.
 *
 * @module domains/player/services/persistence/enhance-prefs
 * @remarks Every field falls back to its default on its own, so an older or
 * hand-edited value never turns the pipeline on by accident.
 */
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import type {
  FilterLevel,
  FilterSettings,
  OutputResolution,
  PresetId,
  UpscalerId,
} from '@player/filters/types'

const LEVELS: readonly FilterLevel[] = ['off', 'soft', 'medium', 'strong']
const PRESETS: readonly PresetId[] = ['saver', 'balanced', 'max', 'custom']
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

/** Builds valid {@link FilterSettings} from any parsed JSON value. */
export const sanitizeEnhance = (input: unknown): FilterSettings => {
  const raw = (
    typeof input === 'object' && input !== null ? input : {}
  ) as Record<string, unknown>
  const base = DEFAULT_FILTER_SETTINGS
  return {
    enabled: flag(raw.enabled, base.enabled),
    preset: oneOf(raw.preset, PRESETS, base.preset),
    upscaler: oneOf(raw.upscaler, UPSCALERS, base.upscaler),
    deblock: oneOf(raw.deblock, LEVELS, base.deblock),
    denoise: oneOf(raw.denoise, LEVELS, base.denoise),
    temporalDenoise: flag(raw.temporalDenoise, base.temporalDenoise),
    deband: oneOf(raw.deband, LEVELS, base.deband),
    sharpen: oneOf(raw.sharpen, LEVELS, base.sharpen),
    output: oneOf(raw.output, OUTPUTS, base.output),
    autoDisable: flag(raw.autoDisable, base.autoDisable),
    showFrameTime: flag(raw.showFrameTime, base.showFrameTime),
  }
}
