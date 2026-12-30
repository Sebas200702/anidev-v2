/**
 * Writes to the enhancement settings kept in the player prefs.
 *
 * @module domains/player/services/enhance/prefs
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import type { FilterSettings } from '@player/filters/types'

/** Replaces the settings with the result of `update`. */
export const updateEnhanceSettings = (
  update: (settings: FilterSettings) => FilterSettings
): void =>
  playerStore.setState((state) => ({
    prefs: { ...state.prefs, enhance: update(state.prefs.enhance) },
  }))

/** Turns the filters off and keeps every tuned option. */
export const turnOffEnhance = (): void =>
  updateEnhanceSettings((settings) => ({ ...settings, enabled: false }))

/** Keeps the filters running on battery from now on. */
export const allowEnhanceOnBattery = (): void =>
  playerStore.setState((state) => ({
    prefs: {
      ...state.prefs,
      saving: { ...state.prefs.saving, isEnhancePaused: false },
    },
  }))

/** Back to the built-in image settings; the toast brings the tuned ones back. */
export const resetImageSettings = (): void => {
  const previous = playerStore.getState().prefs.enhance
  updateEnhanceSettings(() => DEFAULT_FILTER_SETTINGS)
  toast({
    id: 'image-reset',
    kind: 'success',
    title: clientText('Back to default'),
    detail: clientText('Image settings'),
    action: {
      label: clientText('Undo'),
      run: () => updateEnhanceSettings(() => previous),
    },
  })
}
