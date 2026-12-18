/**
 * Settings produced by the fine-tuning level.
 *
 * @module domains/player/utils/enhance-menu/tuning
 */
import { PRESET_SETTINGS, UPSCALER_TUNING } from '@player/filters/constants'
import type {
  FilterSettings,
  FilterTuning,
  PresetId,
  UpscalerId,
} from '@player/filters/types'

/** An upscaler together with the stages it needs to look right. */
export const withUpscaler = (upscaler: UpscalerId) => ({
  upscaler,
  ...UPSCALER_TUNING[upscaler],
})

/** Options a viewer tunes by hand in the image settings. */
export type EnhanceTuning = Partial<FilterTuning>

/**
 * Settings after a change in the image settings panel.
 *
 * @remarks Tuning an option keeps the values of the preset it leaves, turns
 * the preset into `custom` and switches the filters on, so the change is
 * visible at once. A new upscaler brings the stages it needs; they can be
 * changed afterwards. Choosing a preset does the same without going custom.
 */
export const applyPanelChange = (
  settings: FilterSettings,
  change: EnhanceTuning | { preset: Exclude<PresetId, 'custom'> }
): FilterSettings => {
  if ('preset' in change)
    return { ...settings, enabled: true, preset: change.preset }
  const base =
    settings.preset === 'custom'
      ? settings
      : { ...settings, ...PRESET_SETTINGS[settings.preset] }
  const stages = change.upscaler ? withUpscaler(change.upscaler) : {}
  return { ...base, ...stages, ...change, enabled: true, preset: 'custom' }
}
