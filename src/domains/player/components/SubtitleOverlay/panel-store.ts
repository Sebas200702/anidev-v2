/**
 * Open state of the subtitle style panel.
 *
 * @module domains/player/components/SubtitleOverlay/panel-store
 * @remarks
 * Tiny UI-only store shared by the «Subtítulos · Estilo» ticket and the panel,
 * which live in different portals.
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

const panelStore = createStore<{ isOpen: boolean }>()(() => ({ isOpen: false }))

/** Opens or closes the panel. */
export const setSubtitlePanelOpen = (isOpen: boolean): void =>
  panelStore.setState({ isOpen })

/** Toggles the panel. */
export const toggleSubtitlePanel = (): void =>
  panelStore.setState((state) => ({ isOpen: !state.isOpen }))

/** Whether the panel is open. */
export const useSubtitlePanelOpen = (): boolean =>
  useStore(panelStore, (state) => state.isOpen)
