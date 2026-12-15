/**
 * Settings aside store — open state and navigation stack.
 *
 * @module domains/player/services/settings-aside/store
 * @remarks
 * One aside holds every player setting (mockup "Patrones", FIG D): the gear
 * or `S` opens it at the root, a section row pushes its detail view and back
 * pops it, and Esc, ✕ or the gear close it. It never touches playback: what
 * was playing keeps playing behind it, so a change (quality, subtitles,
 * enhancement) shows live.
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

export interface SettingsAsideState {
  isOpen: boolean
  /** Detail views opened from the root, innermost last. */
  stack: string[]
}

export const settingsAsideStore = createStore<SettingsAsideState>()(() => ({
  isOpen: false,
  stack: [],
}))

/** Closes and drops the navigation stack. */
export const closeSettings = (): void => {
  if (!settingsAsideStore.getState().isOpen) return
  settingsAsideStore.setState({ isOpen: false, stack: [] })
}

/** Opens at the root. */
export const openSettings = (): void =>
  settingsAsideStore.setState({ isOpen: true, stack: [] })

/** The gear: opens, or closes when already open. */
export const toggleSettings = (): void =>
  settingsAsideStore.getState().isOpen ? closeSettings() : openSettings()

/** Section › detail. */
export const pushSettingsView = (view: string): void =>
  settingsAsideStore.setState((state) => ({ stack: [...state.stack, view] }))

/** ← back one level (no-op at the root). */
export const popSettingsView = (): void =>
  settingsAsideStore.setState((state) => ({ stack: state.stack.slice(0, -1) }))

export const useSettingsAside = <T>(
  select: (state: SettingsAsideState) => T
): T => useStore(settingsAsideStore, select)
