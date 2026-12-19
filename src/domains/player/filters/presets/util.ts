/**
 * Preset resolution: stored settings + capabilities -> what really runs.
 *
 * @module domains/player/filters/presets/util
 */
import { PRESET_SETTINGS, UPSCALER_FALLBACK } from '@player/filters/constants'
import type {
  FilterCapabilities,
  FilterSettings,
  UpscalerId,
} from '@player/filters/types'

function pickUpscaler(
  wanted: UpscalerId,
  caps: FilterCapabilities
): UpscalerId {
  if (caps.upscalers[wanted].available) return wanted
  const start = UPSCALER_FALLBACK.indexOf(wanted)
  const order =
    start >= 0 ? UPSCALER_FALLBACK.slice(start + 1) : UPSCALER_FALLBACK
  return order.find((id) => caps.upscalers[id].available) ?? 'off'
}

/**
 * Applies the preset, then downgrades whatever the device cannot run.
 *
 * @remarks `real-cugan` is not in the fallback order, so it falls to the
 * first available entry. An unsupported device turns the pipeline off.
 */
export function resolveSettings(
  settings: FilterSettings,
  caps: FilterCapabilities
): FilterSettings {
  const base =
    settings.preset === 'custom'
      ? settings
      : { ...settings, ...PRESET_SETTINGS[settings.preset] }
  if (caps.backend === null || !caps.cleanup.available) {
    return { ...base, enabled: false, upscaler: 'off' }
  }
  return {
    ...base,
    upscaler: pickUpscaler(base.upscaler, caps),
    temporalDenoise: base.temporalDenoise && caps.temporalDenoise.available,
  }
}
