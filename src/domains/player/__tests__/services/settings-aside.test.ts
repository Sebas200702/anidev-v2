/**
 * The settings aside: opens at the root, pauses what was playing, navigates
 * section › detail and back, and on close resumes only if it was playing.
 *
 * @module domains/player/__tests__/services/settings-aside
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const controls = vi.hoisted(() => ({ play: vi.fn(), pause: vi.fn() }))
const status = vi.hoisted(() => ({ value: 'playing' }))
vi.mock('@player/services/coordinator', () => ({ playbackControls: controls }))
const listeners = vi.hoisted(() => new Set<(state: unknown) => void>())
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: {
    getState: () => ({ playback: { status: status.value } }),
    subscribe: (listener: (state: unknown) => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  },
}))

/** Simulates the engine reporting a new playback status. */
const report = (value: string) => {
  status.value = value
  for (const listener of [...listeners])
    listener({ playback: { status: value } })
}

const {
  closeSettings,
  openSettings,
  popSettingsView,
  pushSettingsView,
  settingsAsideStore,
  toggleSettings,
} = await import('@player/services/settings-aside')

beforeEach(() => {
  settingsAsideStore.setState({ isOpen: false, stack: [], wasPlaying: false })
  controls.play.mockClear()
  controls.pause.mockClear()
  status.value = 'playing'
})

describe('settings aside', () => {
  it('opens at the root and pauses what was playing', () => {
    pushSettingsView('quality')
    openSettings()
    expect(settingsAsideStore.getState()).toMatchObject({
      isOpen: true,
      stack: [],
    })
    expect(controls.pause).toHaveBeenCalledOnce()
  })

  it('resumes on close only if it was playing', () => {
    openSettings()
    closeSettings()
    expect(controls.play).toHaveBeenCalledOnce()

    status.value = 'paused'
    openSettings()
    closeSettings()
    expect(controls.pause).toHaveBeenCalledOnce()
    expect(controls.play).toHaveBeenCalledOnce()
  })

  it('navigates section › detail and back', () => {
    openSettings()
    pushSettingsView('language')
    pushSettingsView('subtitle-style')
    expect(settingsAsideStore.getState().stack).toEqual([
      'language',
      'subtitle-style',
    ])
    popSettingsView()
    expect(settingsAsideStore.getState().stack).toEqual(['language'])
  })

  it('toggles from the gear', () => {
    toggleSettings()
    expect(settingsAsideStore.getState().isOpen).toBe(true)
    toggleSettings()
    expect(settingsAsideStore.getState().isOpen).toBe(false)
  })

  it('closes without resuming when the click lands on a control', () => {
    openSettings()
    closeSettings({ resume: false })
    expect(settingsAsideStore.getState().isOpen).toBe(false)
    expect(controls.play).not.toHaveBeenCalled()
  })

  it('closes itself when playback starts while it is open', () => {
    status.value = 'paused'
    openSettings()
    report('playing')
    expect(settingsAsideStore.getState().isOpen).toBe(false)
    expect(controls.play).not.toHaveBeenCalled()
    expect(listeners.size).toBe(0)
  })

  it('stays open while what it paused settles', () => {
    openSettings()
    report('paused')
    expect(settingsAsideStore.getState().isOpen).toBe(true)
    closeSettings()
    expect(listeners.size).toBe(0)
  })
})
