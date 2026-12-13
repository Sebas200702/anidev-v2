/**
 * Enhancement switch of the reader settings.
 *
 * @module domains/player/components/MangaReader/use-enhance-toggle
 */
import {
  openEnhancePanel,
  updateEnhanceSettings,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'

/** State and handlers for the settings sheet's "Enhance image" row. */
export const useEnhanceToggle = () => ({
  isEnhanced: usePlayerStore((state) => state.prefs.enhance.enabled),
  onEnhance: (isOn: boolean) =>
    updateEnhanceSettings((current) => ({ ...current, enabled: isOn })),
  onOpenImagePrefs: openEnhancePanel,
})
