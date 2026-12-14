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
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => ({ playback: { status: status.value } }) },
}))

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
})
