/**
 * Writes to the enhancement settings kept in the player prefs.
 *
 * @module domains/player/services/enhance/prefs
 */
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
