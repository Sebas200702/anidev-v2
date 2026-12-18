import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const m = vi.hoisted(() => ({
  state: { queue: { items: {}, order: [] as string[] } } as {
    queue: { items: object; order: string[] }
  },
  current: undefined as unknown,
  dispatch: vi.fn(),
  isTopUpDue: vi.fn(),
  countAutoUpcoming: vi.fn(() => 3),
  setQueueRemaining: vi.fn(),
  fetchEpisodesAfter: vi.fn(),
  getLastQueuedEpisode: vi.fn(() => 0),
  pick: vi.fn(),
}))
vi.mock('@player/commands/dispatch', () => ({ dispatch: m.dispatch }))
vi.mock('@player/services/queue', () => ({
  markAuto: (item: object) => ({ ...item, auto: true }),
}))
vi.mock('@player/stores/use-player-store/selectors', () => ({
  selectCurrentItem: () => m.current,
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => m.state },
}))
vi.mock('@player/utils/queue-window', () => ({
  isTopUpDue: m.isTopUpDue,
  countAutoUpcoming: m.countAutoUpcoming,
}))
vi.mock('@player/utils/queue-window/remaining', () => ({
  setQueueRemaining: m.setQueueRemaining,
}))
vi.mock('@player/utils/next-episode/top-up', () => ({
  fetchEpisodesAfter: m.fetchEpisodesAfter,
  getLastQueuedEpisode: m.getLastQueuedEpisode,
}))
vi.mock('@player/utils/next-episode/upcoming', () => ({
  pickUpcomingEpisodesToEnqueue: m.pick,
}))

import { topUpEpisodes } from '@player/utils/next-episode/top-up-runner'

let malId = 100
const episode = (number: number, id = malId) => ({
  kind: 'episode',
  payload: { malId: id, number },
})

beforeEach(() => {
  vi.clearAllMocks()
  // A fresh anime per test: the runner remembers what it requested.
  malId += 1
  m.current = episode(5)
  m.isTopUpDue.mockReturnValue(true)
  m.getLastQueuedEpisode.mockReturnValue(0)
  m.fetchEpisodesAfter.mockResolvedValue({ episodes: [], total: 50 })
  m.pick.mockReturnValue([])
})

describe('topUpEpisodes', () => {
  it('does nothing when disabled', async () => {
    await topUpEpisodes({ isEnabled: false, malId })
    expect(m.fetchEpisodesAfter).not.toHaveBeenCalled()
  })

  it('does nothing when the current item is not an episode', async () => {
    m.current = { kind: 'music', payload: {} }
    await topUpEpisodes({ isEnabled: true, malId })
    expect(m.fetchEpisodesAfter).not.toHaveBeenCalled()
  })

  it('does nothing when another anime is playing', async () => {
    m.current = episode(5, 999)
    await topUpEpisodes({ isEnabled: true, malId })
    expect(m.fetchEpisodesAfter).not.toHaveBeenCalled()
  })

  it('does nothing while the queue is not low', async () => {
    m.isTopUpDue.mockReturnValue(false)
    await topUpEpisodes({ isEnabled: true, malId })
    expect(m.isTopUpDue).toHaveBeenCalledWith(3)
    expect(m.fetchEpisodesAfter).not.toHaveBeenCalled()
  })

  it('queues the next page after the last queued episode', async () => {
    m.getLastQueuedEpisode.mockReturnValue(30)
    m.fetchEpisodesAfter.mockResolvedValue({
      episodes: [{ number: 31 }],
      total: 80,
    })
    m.pick.mockReturnValue([
      { payload: { number: 31 } },
      { payload: { number: 32 } },
    ])
    await topUpEpisodes({ isEnabled: true, malId })
    expect(m.fetchEpisodesAfter).toHaveBeenCalledWith(malId, 30)
    expect(m.dispatch).toHaveBeenCalledWith({
      type: 'enqueueMany',
      items: [
        { payload: { number: 31 }, auto: true },
        { payload: { number: 32 }, auto: true },
      ],
    })
    expect(m.setQueueRemaining).toHaveBeenCalledWith(`anime:${malId}`, 48)
  })

  it('starts after the playing episode when the queue holds none later', async () => {
    m.pick.mockReturnValue([])
    await topUpEpisodes({ isEnabled: true, malId })
    expect(m.fetchEpisodesAfter).toHaveBeenCalledWith(malId, 5)
    expect(m.dispatch).not.toHaveBeenCalled()
    expect(m.setQueueRemaining).toHaveBeenCalledWith(`anime:${malId}`, 45)
  })

  it('asks once per last queued episode', async () => {
    await topUpEpisodes({ isEnabled: true, malId })
    await topUpEpisodes({ isEnabled: true, malId })
    expect(m.fetchEpisodesAfter).toHaveBeenCalledTimes(1)
  })

  it('may ask again after the API gave no total', async () => {
    m.fetchEpisodesAfter.mockResolvedValueOnce({
      episodes: [],
      total: undefined,
    })
    await topUpEpisodes({ isEnabled: true, malId })
    expect(m.setQueueRemaining).not.toHaveBeenCalled()
    await topUpEpisodes({ isEnabled: true, malId })
    expect(m.fetchEpisodesAfter).toHaveBeenCalledTimes(2)
    expect(m.setQueueRemaining).toHaveBeenCalledTimes(1)
  })
})
