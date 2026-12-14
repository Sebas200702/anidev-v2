/**
 * Settings aside store — open state, navigation stack and pause/resume.
 *
 * @module domains/player/services/settings-aside/store
 * @remarks
 * One aside holds every player setting (mockup "Patrones", FIG D): the gear
 * or `S` opens it at the root, opening pauses what was playing, a section
 * row pushes its detail view and back pops it, and closing (Esc, ✕, gear)
 * resumes only if it was playing before — a viewer who had paused stays
 * paused. Playback that starts while it is open (a click on the video, a
 * media key) closes it: the aside never sits over a playing picture.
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

let stopWatching: (() => void) | null = null

interface CloseOptions {
  /** `false` when the click that closes it acts on playback itself. */
  resume?: boolean
}

/** Closes and resumes only if playback was running at open. */
export const closeSettings = ({ resume = true }: CloseOptions = {}): void => {
  const { isOpen, wasPlaying } = settingsAsideStore.getState()
  if (!isOpen) return
  stopWatching?.()
  stopWatching = null
  settingsAsideStore.setState({ isOpen: false, stack: [], wasPlaying: false })
  if (wasPlaying && resume) playbackControls.play()
}

/** Closes when playback turns to playing while the aside is open. */
const watchPlayback = (initial: string): void => {
  stopWatching?.()
  let last = initial
  stopWatching = playerStore.subscribe((state) => {
    const { status } = state.playback
    if (status === 'playing' && last !== 'playing')
      closeSettings({ resume: false })
    last = status
  })
}

/** Opens at the root and pauses what was playing. */
export const openSettings = (): void => {
  const status = playerStore.getState().playback.status
  const wasPlaying = status === 'playing'
  settingsAsideStore.setState({ isOpen: true, stack: [], wasPlaying })
  watchPlayback(status)
  if (wasPlaying) playbackControls.pause()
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
