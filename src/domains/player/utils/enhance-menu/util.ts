/**
 * MEJORA menu model: rows, ticket value and the settings a choice produces.
 *
 * @module domains/player/utils/enhance-menu/util
 */
import { PRESET_SETTINGS, UNAVAILABLE_COPY } from '@player/filters/constants'
import type {
  FilterCapabilities,
  FilterSettings,
  OptionAvailability,
  PresetId,
  UpscalerId,
} from '@player/filters/types'
import {
  CHECKING_COPY,
  LOW_RES_HEIGHT,
  MENU_FILTERS,
  MENU_PRESETS,
  PRESET_LABELS,
  UPSCALER_LABELS,
  UPSCALER_SHORT,
} from './constants'

/** What the viewer picked in the menu. */
export type EnhanceChoice =
  | { kind: 'off' }
  | { kind: 'preset'; preset: Exclude<PresetId, 'custom'> }
  | { kind: 'filter'; upscaler: UpscalerId }

/** One selectable row. */
export interface EnhanceRow<T extends string> {
  id: T
  label: string
  isChecked: boolean
  isDisabled: boolean
  reason?: string
}

/** Everything the menu renders. */
export interface EnhanceMenuModel {
  offChecked: boolean
  presets: EnhanceRow<Exclude<PresetId, 'custom'>>[]
  filters: EnhanceRow<UpscalerId>[]
  /** One line when the source is low resolution. */
  hint?: string
}

/** Value of the MEJORA ticket: `No`, the preset or the filter. */
export const enhanceTicketValue = (settings: FilterSettings): string => {
  if (!settings.enabled) return 'No'
  if (settings.preset !== 'custom') return PRESET_LABELS[settings.preset]
  return settings.upscaler === 'off'
    ? PRESET_LABELS.custom
    : UPSCALER_SHORT[settings.upscaler]
}

/** Settings after the viewer picks a row. */
export const applyEnhanceChoice = (
  settings: FilterSettings,
  choice: EnhanceChoice
): FilterSettings => {
  if (choice.kind === 'off') return { ...settings, enabled: false }
  if (choice.kind === 'preset')
    return { ...settings, enabled: true, preset: choice.preset }
  const base =
    settings.preset === 'custom'
      ? settings
      : { ...settings, ...PRESET_SETTINGS[settings.preset] }
  return { ...base, enabled: true, preset: 'custom', upscaler: choice.upscaler }
}

/** Why an option is blocked, or `undefined` when it is available. */
const reasonOf = (
  option: OptionAvailability | undefined
): string | undefined => {
  if (!option) return CHECKING_COPY
  return option.available
    ? undefined
    : UNAVAILABLE_COPY[option.reason ?? 'unsupported-device']
}

/** Builds the menu for the current settings, device and source. */
export const buildEnhanceMenu = (input: {
  settings: FilterSettings
  caps: FilterCapabilities | null
  sourceHeight: number
}): EnhanceMenuModel => {
  const { settings, caps, sourceHeight } = input
  const isOn = settings.enabled
  const presetReason = reasonOf(caps?.cleanup)
  return {
    offChecked: !isOn,
    presets: MENU_PRESETS.map((id) => ({
      id,
      label: PRESET_LABELS[id],
      isChecked: isOn && settings.preset === id,
      isDisabled: presetReason !== undefined,
      reason: presetReason,
    })),
    filters: MENU_FILTERS.map((id) => {
      const reason = reasonOf(caps?.upscalers[id])
      return {
        id,
        label: UPSCALER_LABELS[id],
        isChecked:
          isOn && settings.preset === 'custom' && settings.upscaler === id,
        isDisabled: reason !== undefined,
        reason,
      }
    }),
    hint:
      sourceHeight > 0 && sourceHeight < LOW_RES_HEIGHT
        ? `Este vídeo llega en ${sourceHeight}p; puedes mejorarlo en tu dispositivo.`
        : undefined,
  }
}

/** Options a viewer tunes by hand in the image settings. */
export type EnhanceTuning = Partial<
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
>

/**
 * Settings after a change in the image settings panel.
 *
 * @remarks Tuning an option keeps the values of the preset it leaves, turns
 * the preset into `custom` and switches the filters on, so the change is
 * visible at once. Choosing a preset does the same without going custom.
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
  return { ...base, ...change, enabled: true, preset: 'custom' }
}
