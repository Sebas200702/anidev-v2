// @vitest-environment happy-dom
/**
 * Trailer dock bar container: visibility rules and the view props it builds.
 *
 * @module domains/player/__tests__/components/trailer-dock-bar-model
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

const shown = () => document.querySelector('[data-testid="view"]') !== null

describe('TrailerDockBar', () => {
  it('renders nothing for a non-trailer item', () => {
    m.item = { kind: 'episode' }
    mount(<TrailerDockBar />)
    expect(shown()).toBe(false)
  })

  it('renders nothing before the frame connected', () => {
    m.connected = false
    mount(<TrailerDockBar />)
    expect(shown()).toBe(false)
  })

  it('builds the view from the item, the queue and fallback rates', () => {
    mount(<TrailerDockBar />)
    expect(shown()).toBe(true)
    expect(m.props).toMatchObject({
      title: 'Item title',
      subtitle: 'Item subtitle',
      detail: 'Next · Next trailer',
      queueCount: 2,
      youtubeUrl: 'yt:yt1@30',
      positionLabel: expect.any(String),
    })
    expect(m.props?.rates).toEqual(expect.arrayContaining([1]))
  })

  it('prefers the fetched metadata and the live player details', () => {
    m.meta = { title: 'Real title', author: 'Channel' }
    m.details = {
      rates: [1, 2],
      captions: { active: null },
      qualityHeight: 1080,
    }
    mount(<TrailerDockBar />)
    expect(m.props).toMatchObject({
      title: 'Real title',
      subtitle: 'Channel',
      rates: [1, 2],
      qualityHeight: 1080,
    })
  })

  it('shows Paused, or no detail for the last trailer', () => {
    m.status = 'paused'
    mount(<TrailerDockBar />)
    expect(m.props?.detail).toBe('Paused')
    m.status = 'playing'
    m.upcoming = []
    mount(<TrailerDockBar />)
    expect(m.props?.detail).toBeUndefined()
    expect(m.props?.queueCount).toBe(1)
  })
})
