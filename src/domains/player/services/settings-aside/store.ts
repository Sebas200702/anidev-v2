/**
 * Settings aside store — open state, navigation stack and pause/resume.
 *
 * @module domains/player/services/settings-aside/store
 * @remarks
 * One aside holds every player setting (mockup "Patrones", FIG D): the gear
 * or `S` opens it at the root, opening pauses what was playing, a section
 * row pushes its detail view and back pops it, and closing (Esc, ✕, gear)
 * resumes only if it was playing before — a viewer who had paused stays
 * paused.
 */
import { playbackControls } from '@player/services/coordinator'
import { playerStore } from '@player/stores/use-player-store/store'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

export interface SettingsAsideState {
  isOpen: boolean
  /** Detail views opened from the root, innermost last. */
  stack: string[]
  /** Playback was running when the aside opened. */
  wasPlaying: boolean
}

export const settingsAsideStore = createStore<SettingsAsideState>()(() => ({
  isOpen: false,
  stack: [],
  wasPlaying: false,
}))

/** Opens at the root and pauses what was playing. */
export const openSettings = (): void => {
  const wasPlaying = playerStore.getState().playback.status === 'playing'
  settingsAsideStore.setState({ isOpen: true, stack: [], wasPlaying })
  if (wasPlaying) playbackControls.pause()
}

/** Closes and resumes only if playback was running at open. */
export const closeSettings = (): void => {
  const { isOpen, wasPlaying } = settingsAsideStore.getState()
  if (!isOpen) return
  settingsAsideStore.setState({ isOpen: false, stack: [], wasPlaying: false })
  if (wasPlaying) playbackControls.play()
}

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
