// @vitest-environment happy-dom
/**
 * Trailer dock bar container: previous, next and mute actions.
 *
 * @module domains/player/__tests__/components/trailer-dock-bar-actions
 */
import { TrailerDockBar } from '@player/components/TrailerDockBar/TrailerDockBar'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '../helpers/mount'

const m = vi.hoisted(() => ({
  item: undefined as unknown,
  status: 'playing',
  position: 30,
  upcoming: ['u1'] as string[],
  details: undefined as unknown,
  meta: undefined as unknown,
  connected: true,
  dispatch: vi.fn(),
  setState: vi.fn(),
  props: undefined as Record<string, (...a: unknown[]) => unknown> | undefined,
}))
vi.mock('@player/commands', () => ({ dispatch: m.dispatch }))
vi.mock('@player/components/MediaShell/browser', () => ({
  toggleFullscreen: vi.fn(),
}))
vi.mock('@player/components/QueueDrawer/open-queue', () => ({
  openQueue: vi.fn(),
}))
vi.mock('@player/services/coordinator', () => ({
  playbackControls: {
    toggle: vi.fn(),
    seek: vi.fn(),
    setRate: vi.fn(),
    setCaptions: vi.fn(),
  },
}))
vi.mock('@player/stores/use-player-store', () => ({
  selectUpcomingUids: () => m.upcoming,
  useCurrentItem: () => m.item,
  usePlaybackStatus: () => m.status,
  usePlaybackPosition: () => m.position,
  usePlaybackDuration: () => 200,
  usePlayerStore: (select: (state: unknown) => unknown) =>
    select({
      prefs: { isMuted: false },
      playback: { rate: 1, details: m.details },
      queue: { items: { u1: { title: 'Next trailer' } } },
    }),
}))
vi.mock('@player/services/trailer-meta', () => ({
  useTrailerMeta: (select: (state: unknown) => unknown) =>
    select({ byId: { yt1: m.meta } }),
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: {
    getState: () => ({ playback: { positionSeconds: 12 } }),
    setState: m.setState,
  },
}))
vi.mock('@player/utils/playback-position', () => ({ getPositionAt: () => 12 }))
vi.mock('@player/utils/trailer-item', () => ({
  buildYouTubeWatchUrl: (id: string, at: number) => `yt:${id}@${at}`,
  isTrailerConnected: () => m.connected,
}))
vi.mock('@player/components/TrailerDockBar/TrailerDockBarView', () => ({
  TrailerDockBarView: (props: Record<string, never>) => {
    m.props = props
    return <div data-testid="view" />
  },
}))

const trailer = {
  kind: 'trailer',
  title: 'Item title',
  subtitle: 'Item subtitle',
  payload: { youtubeId: 'yt1' },
}

beforeEach(() => {
  vi.clearAllMocks()
  m.item = trailer
  m.status = 'playing'
  m.upcoming = ['u1']
  m.details = undefined
  m.meta = undefined
  m.connected = true
  m.props = undefined
})

describe('TrailerDockBar actions', () => {
  it('dispatches previous with the live position and next as a user action', () => {
    mount(<TrailerDockBar />)
    m.props?.onPrevious()
    m.props?.onNext()
    expect(m.dispatch.mock.calls).toEqual([
      [{ type: 'previous', positionSeconds: 12 }],
      [{ type: 'next', reason: 'user' }],
    ])
  })

  it('toggles mute through the store', () => {
    mount(<TrailerDockBar />)
    m.props?.onToggleMute()
    const update = m.setState.mock.calls[0][0]
    expect(update({ prefs: { isMuted: false } }).prefs.isMuted).toBe(true)
  })
})
