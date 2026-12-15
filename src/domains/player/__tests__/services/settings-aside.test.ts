/**
 * The settings aside: opens at the root, navigates section › detail and
 * back, and never touches playback — opening does not pause, closing does
 * not resume, and playback can run while it is open.
 *
 * @module domains/player/__tests__/services/settings-aside
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const controls = vi.hoisted(() => ({ play: vi.fn(), pause: vi.fn() }))
vi.mock('@player/services/coordinator', () => ({ playbackControls: controls }))

const {
  closeSettings,
  openSettings,
  popSettingsView,
  pushSettingsView,
  settingsAsideStore,
  toggleSettings,
} = await import('@player/services/settings-aside')
const { playerStore } = await import('@player/stores/use-player-store/store')

/** The engine reports playback running. */
const setPlaying = () =>
  playerStore.setState((state) => ({
    playback: { ...state.playback, status: 'playing' },
  }))

beforeEach(() => {
  settingsAsideStore.setState({ isOpen: false, stack: [] })
  controls.play.mockClear()
  controls.pause.mockClear()
  setPlaying()
})

describe('settings aside', () => {
  it('opens at the root without pausing', () => {
    pushSettingsView('quality')
    openSettings()
    expect(settingsAsideStore.getState()).toMatchObject({
      isOpen: true,
      stack: [],
    })
    expect(controls.pause).not.toHaveBeenCalled()
  })

  it('closes without resuming or pausing', () => {
    openSettings()
    closeSettings()
    expect(settingsAsideStore.getState().isOpen).toBe(false)
    expect(controls.play).not.toHaveBeenCalled()
    expect(controls.pause).not.toHaveBeenCalled()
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

  it('stays open while playback runs', () => {
    openSettings()
    setPlaying()
    playerStore.setState((state) => ({
      playback: { ...state.playback, status: 'paused' },
    }))
    setPlaying()
    expect(settingsAsideStore.getState().isOpen).toBe(true)
  })

  it('toggles from the gear', () => {
    toggleSettings()
    expect(settingsAsideStore.getState().isOpen).toBe(true)
    toggleSettings()
    expect(settingsAsideStore.getState().isOpen).toBe(false)
  })
})
