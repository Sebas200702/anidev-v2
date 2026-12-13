/**
 * Open state of the preferences panel.
 *
 * @module domains/player/services/prefs-panel/store
 * @remarks
 * Kept apart from the runtime store so the shell and the page toolbar can
 * open it without loading the panel code.
 */
import {
  PREFS_SECTIONS,
  type PrefsSectionId,
} from '@player/utils/prefs-sections'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

/** Open flag and the section on screen. */
export interface PrefsPanelState {
  isOpen: boolean
  section: PrefsSectionId
}

const FIRST = PREFS_SECTIONS[0]?.id ?? 'playback'

/** Singleton panel store. */
export const prefsPanelStore = createStore<PrefsPanelState>()(() => ({
  isOpen: false,
  section: FIRST,
}))

/** Opens the panel, on `section` when it is a known one. */
export const openPrefsPanel = (section: PrefsSectionId = FIRST): void =>
  prefsPanelStore.setState({
    isOpen: true,
    section: PREFS_SECTIONS.some((entry) => entry.id === section)
      ? section
      : FIRST,
  })

/** Closes the panel. */
export const closePrefsPanel = (): void =>
  prefsPanelStore.setState({ isOpen: false })

/** Moves the open panel to another section. */
export const selectPrefsSection = (section: PrefsSectionId): void =>
  prefsPanelStore.setState({ section })

/** Subscribes a component to the panel state. */
export const usePrefsPanel = (): PrefsPanelState => useStore(prefsPanelStore)
