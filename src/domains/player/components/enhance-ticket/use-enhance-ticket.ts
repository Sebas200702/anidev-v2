/**
 * Props of the MEJORA ticket from the prefs and the device check.
 *
 * @module domains/player/components/enhance-ticket/use-enhance-ticket
 */
import {
  allowEnhanceOnBattery,
  loadCapabilities,
  updateEnhanceSettings,
  useEnhanceCaps,
  useEnhanceRuntime,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'
import {
  applyEnhanceChoice,
  buildEnhanceMenu,
  type EnhanceChoice,
  enhanceTicketValue,
} from '@player/utils/enhance-menu'
import { useEffect } from 'react'
import type { EnhanceTicketProps } from './types'

/**
 * @param sourceHeight - Height of the video the viewer receives, 0 if unknown
 * @remarks Checks the device the first time a ticket mounts.
 */
export const useEnhanceTicket = (sourceHeight: number): EnhanceTicketProps => {
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const caps = useEnhanceCaps()
  const isActive = useEnhanceRuntime((state) => state.isActive)
  const still = useEnhanceRuntime((state) => state.still)
  const isBatteryPaused = useEnhanceRuntime((state) => state.isBatteryPaused)
  useEffect(() => void loadCapabilities(), [])
  return {
    value: enhanceTicketValue(settings),
    isActive: isActive || (settings.enabled && still.isActive),
    isPending: settings.enabled && still.pending > 0,
    notice: settings.enabled ? still.notice : null,
    menu: buildEnhanceMenu({ settings, caps, sourceHeight }),
    onUseOnBattery: isBatteryPaused ? allowEnhanceOnBattery : undefined,
    onChoose: (choice: EnhanceChoice) =>
      updateEnhanceSettings((current) => applyEnhanceChoice(current, choice)),
  }
}
