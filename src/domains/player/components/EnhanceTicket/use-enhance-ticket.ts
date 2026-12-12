/**
 * Props of the MEJORA ticket from the prefs and the device check.
 *
 * @module domains/player/components/EnhanceTicket/use-enhance-ticket
 */
import {
  loadCapabilities,
  openEnhancePanel,
  useEnhanceCaps,
  useEnhanceRuntime,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  applyEnhanceChoice,
  buildEnhanceMenu,
  type EnhanceChoice,
  enhanceTicketValue,
} from '@player/utils/enhance-menu'
import { useEffect } from 'react'
import type { EnhanceTicketProps } from './EnhanceTicket'

/**
 * @param sourceHeight - Height of the video the viewer receives, 0 if unknown
 * @remarks Checks the device the first time a ticket mounts.
 */
export const useEnhanceTicket = (sourceHeight: number): EnhanceTicketProps => {
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const caps = useEnhanceCaps()
  const isActive = useEnhanceRuntime((state) => state.isActive)
  useEffect(() => void loadCapabilities(), [])
  return {
    value: enhanceTicketValue(settings),
    isActive,
    menu: buildEnhanceMenu({ settings, caps, sourceHeight }),
    onChoose: (choice: EnhanceChoice) =>
      playerStore.setState((state) => ({
        prefs: {
          ...state.prefs,
          enhance: applyEnhanceChoice(state.prefs.enhance, choice),
        },
      })),
    onOpenSettings: openEnhancePanel,
  }
}
