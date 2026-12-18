// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
const m = vi.hoisted(() => ({
  current: { uid: 'e1' } as { uid: string } | undefined,
  isEnabled: true,
  autoUpcoming: 3,
  order: ['e1'],
  pick: vi.fn(() => [{ id: 'picked' }]),
  seed: vi.fn(),
  topUp: vi.fn(),
}))
vi.mock('@player/services/queue', () => ({
  markAuto: (item: object) => ({ ...item, auto: true }),
}))
vi.mock('@player/utils/next-episode', () => ({
  pickUpcomingEpisodesToEnqueue: m.pick,
  seedUpcomingEpisodes: m.seed,
  topUpEpisodes: m.topUp,
}))
vi.mock('@player/utils/queue-window', () => ({
  countAutoUpcoming: () => m.autoUpcoming,
}))
vi.mock('@player/stores/use-player-store', () => ({
  useCurrentItem: () => m.current,
  usePlayerStore: (select: (s: unknown) => unknown) =>
    select({
      prefs: { queue: { autoNext: m.isEnabled ? ['episode'] : [] } },
      queue: {},
    }),
}))
vi.mock('@player/stores/use-player-store/selectors', () => ({
  selectCurrentItem: () => m.current,
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => ({ queue: { order: m.order } }) },
}))

import { useNextEpisodeEnqueue } from '@player/components/MediaShell/use-next-enqueue'

let root: Root
let host: HTMLElement
type Args = Parameters<typeof useNextEpisodeEnqueue>
const Probe = ({ args }: { args: Args }) => {
  useNextEpisodeEnqueue(...args)
  return null
}
const mount = (...args: Args) =>
  act(async () => root.render(<Probe args={args} />))

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.clearAllMocks()
  m.isEnabled = true
  m.current = { uid: 'e1' }
  host = document.createElement('div')
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
})

describe('useNextEpisodeEnqueue', () => {
  it('does nothing while the dock is not the current episode', async () => {
    await mount({}, false, 21)
    expect(m.pick).not.toHaveBeenCalled()
    expect(m.seed).not.toHaveBeenCalled()
  })

  it('queues the episodes the page lists, marked automatic', async () => {
    const upcoming = [{ number: 6, title: 'Six' }]
    await mount({}, true, 21, upcoming)
    expect(m.pick).toHaveBeenCalledWith({
      isEnabled: true,
      current: m.current,
      upcoming,
      order: ['e1'],
      pageMalId: 21,
    })
    expect(m.seed).toHaveBeenCalledWith([{ id: 'picked', auto: true }])
    expect(m.topUp).toHaveBeenCalledWith({ isEnabled: true, malId: 21 })
  })

  it('falls back to the dock next episode when the page lists none', async () => {
    await mount(
      { nextNumber: 7, nextTitle: 'Seven', nextImageUrl: '/7.webp' },
      true,
      21
    )
    expect(m.pick).toHaveBeenCalledWith(
      expect.objectContaining({
        upcoming: [{ number: 7, title: 'Seven', imageUrl: '/7.webp' }],
      })
    )
  })

  it('has nothing to queue without a list or a next episode', async () => {
    await mount({}, true, 21)
    expect(m.pick).toHaveBeenCalledWith(
      expect.objectContaining({ upcoming: [] })
    )
  })

  it('does not top up without the anime of the page', async () => {
    await mount({}, true, undefined, [{ number: 6 }])
    expect(m.seed).toHaveBeenCalled()
    expect(m.topUp).not.toHaveBeenCalled()
  })

  it('passes the preference when auto-next is off', async () => {
    m.isEnabled = false
    await mount({}, true, 21, [{ number: 6 }])
    expect(m.pick).toHaveBeenCalledWith(
      expect.objectContaining({ isEnabled: false })
    )
    expect(m.topUp).toHaveBeenCalledWith({ isEnabled: false, malId: 21 })
  })

  it('does not run again for the same inputs', async () => {
    const upcoming = [{ number: 6 }]
    await mount({}, true, 21, upcoming)
    await mount({}, true, 21, [{ number: 6 }])
    expect(m.pick).toHaveBeenCalledTimes(1)
  })
})
