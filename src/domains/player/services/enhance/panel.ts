/**
 * Open state of the image settings panel.
 *
 * @module domains/player/services/enhance/panel
 * @remarks
 * Kept apart from the runtime store so the shell can watch it without
 * loading the filter code.
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

/** Open flag of the panel. */
export interface EnhancePanelState {
  isOpen: boolean
}

/** Singleton panel store. */
export const enhancePanelStore = createStore<EnhancePanelState>()(() => ({
  isOpen: false,
}))

/** Opens the image settings panel (from the MEJORA menu or the preferences). */
export const openEnhancePanel = (): void =>
  enhancePanelStore.setState({ isOpen: true })

/** Closes the panel. */
export const closeEnhancePanel = (): void =>
  enhancePanelStore.setState({ isOpen: false })

/** Subscribes a component to the open flag. */
export const useEnhancePanelOpen = (): boolean =>
  useStore(enhancePanelStore, (state) => state.isOpen)
