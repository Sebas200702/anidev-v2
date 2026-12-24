// @vitest-environment happy-dom
/**
 * Episode shortcuts: key resolution gated on an episode, context handed to
 * the runner (position, volume, subtitle, dock navigation).
 *
 * @module domains/player/__tests__/components/use-episode-shortcuts
 */
import { useEpisodeShortcuts } from '@player/components/MediaShell/use-episode-shortcuts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@player/__tests__/helpers/render-hook'

const m = vi.hoisted(() => ({
  resolveShortcut: vi.fn(),
  runShortcut: vi.fn(),
  navigateTo: vi.fn(),
  toggleFullscreen: vi.fn(),
  setState: vi.fn(),
  current: { kind: 'episode' } as { kind: string } | undefined,
}))
vi.mock('@player/engines/episode/shortcuts', () => ({
  resolveShortcut: m.resolveShortcut,
  runShortcut: m.runShortcut,
  pickDefaultSubtitle: () => 'es',
}))
vi.mock('@player/engines/episode/session', () => ({
  episodeControls: {
    setRate: vi.fn(),
    togglePip: vi.fn(),
    selectSubtitle: vi.fn(),
  },
  episodeSessionStore: {
    getState: () => ({
      chapters: [],
      subtitles: [],
      selectedKey: null,
      subtitleLanguage: 'en',
    }),
  },
}))
vi.mock('@player/services/coordinator', () => ({
  playbackControls: { toggle: vi.fn(), seek: vi.fn(), setVolume: vi.fn() },
}))
vi.mock('@player/utils/episode-bar', () => ({
  buildSections: () => ({ segment: { end: 90 } }),
}))
vi.mock('@player/utils/playback-position', () => ({
  getPositionAt: () => 42,
}))
vi.mock('@player/stores/use-player-store/selectors', () => ({
  selectCurrentItem: () => m.current,
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: {
    getState: () => ({
      playback: { rate: 1.5, durationSeconds: 1400 },
      prefs: { volume: 0.7, isMuted: false },
      queue: { items: {}, playOrder: [], cursor: -1, history: [] },
    }),
    setState: m.setState,
  },
}))
vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: m.navigateTo,
  toggleFullscreen: m.toggleFullscreen,
}))

const keydown = () => {
  const event = new KeyboardEvent('keydown', {
    key: 'k',
    bubbles: true,
    cancelable: true,
  })
  document.dispatchEvent(event)
  return event
}

beforeEach(() => {
  vi.clearAllMocks()
  m.current = { kind: 'episode' }
  m.resolveShortcut.mockReturnValue('toggle')
  document.body.innerHTML =
    '<div data-player-dock data-next-href="/e/2" data-previous-href="/e/0"></div>'
})

describe('useEpisodeShortcuts', () => {
  it('runs the resolved action with the live playback context', () => {
    const { unmount } = renderHook(useEpisodeShortcuts)
    const event = keydown()

    expect(event.defaultPrevented).toBe(true)
    const [action, ctx] = m.runShortcut.mock.calls[0]
    expect(action).toBe('toggle')
    expect(ctx).toMatchObject({
      position: 42,
      duration: 1400,
      volume: 0.7,
      rate: 1.5,
      segmentEnd: 90,
      subtitleLanguage: 'en',
      defaultSubtitle: 'es',
    })
    unmount()
  })

  it('toggles mute through the store', () => {
    const { unmount } = renderHook(useEpisodeShortcuts)
    keydown()
    const ctx = m.runShortcut.mock.calls[0][1]
    ctx.toggleMute()
    const update = m.setState.mock.calls[0][0]
    expect(update({ prefs: { isMuted: false, volume: 1 } }).prefs.isMuted).toBe(
      true
    )
    unmount()
  })

  it('does nothing for a key without a shortcut', () => {
    m.resolveShortcut.mockReturnValue(undefined)
    const { unmount } = renderHook(useEpisodeShortcuts)
    const event = keydown()
    expect(m.runShortcut).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
    unmount()
  })

  it('stays out of the way unless an episode is playing', () => {
    m.current = { kind: 'music' }
    const { unmount } = renderHook(useEpisodeShortcuts)
    keydown()
    expect(m.resolveShortcut).not.toHaveBeenCalled()
    unmount()
  })

  it('navigates to the dock links, and to nothing without them', () => {
    const { unmount } = renderHook(useEpisodeShortcuts)
    keydown()
    const ctx = m.runShortcut.mock.calls[0][1]
    ctx.goNext()
    ctx.goPrevious()
    expect(m.navigateTo.mock.calls).toEqual([['/e/2'], ['/e/0']])

    document.body.innerHTML = ''
    m.navigateTo.mockClear()
    keydown()
    const bare = m.runShortcut.mock.calls[1][1]
    bare.goNext()
    expect(m.navigateTo).not.toHaveBeenCalled()
    unmount()
  })
})
