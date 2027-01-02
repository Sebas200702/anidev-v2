/**
 * Unit tests for seeding the upcoming episodes into the queue.
 *
 * @module domains/player/__tests__/utils/seed-upcoming
 */
import { dispatch } from '@player/commands'
import { markAuto } from '@player/services/queue'
import { playerStore } from '@player/stores/use-player-store/store'
import type { EpisodeItem } from '@player/types'
import { seedUpcomingEpisodes } from '@player/utils/next-episode'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const episode = (number: number): EpisodeItem => ({
  uid: `episode:21:${number}`,
  kind: 'episode',
  resourceId: `episode:21:${number}`,
  title: `Episode ${number}`,
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  context: { kind: 'anime', id: '21' },
  payload: { malId: 21, episodeId: '', number },
})
const numbers = () =>
  playerStore
    .getState()
    .queue.order.map((uid) => playerStore.getState().queue.items[uid])
    .map((item) => (item?.kind === 'episode' ? item.payload.number : -1))

describe('seedUpcomingEpisodes', () => {
  beforeEach(() => playerStore.setState(playerStore.getInitialState(), true))

  it('queues the whole page behind the current item in one store update', () => {
    dispatch({ type: 'playNow', item: episode(5) })
    const listener = vi.fn()
    const unsubscribe = playerStore.subscribe(listener)
    seedUpcomingEpisodes(
      Array.from({ length: 100 }, (_, index) => markAuto(episode(6 + index)))
    )
    unsubscribe()
    expect(listener).toHaveBeenCalledTimes(1)
    expect(numbers().slice(0, 4)).toEqual([5, 6, 7, 8])
    expect(numbers()).toHaveLength(101)
  })

  it('waits behind items the user queued after the current one', () => {
    dispatch({ type: 'playNow', item: episode(5) })
    dispatch({ type: 'enqueue', item: episode(50) })
    seedUpcomingEpisodes([markAuto(episode(6)), markAuto(episode(7))])
    expect(numbers()).toEqual([5, 50, 6, 7])
  })

  it('goes before later episodes already waiting', () => {
    dispatch({ type: 'playNow', item: episode(1) })
    dispatch({ type: 'enqueue', item: episode(50) })
    seedUpcomingEpisodes([markAuto(episode(4))])
    seedUpcomingEpisodes([markAuto(episode(2)), markAuto(episode(3))])
    expect(numbers()).toEqual([1, 50, 2, 3, 4])
  })

  it('puts what comes later behind the episodes already waiting', () => {
    dispatch({ type: 'playNow', item: episode(1) })
    seedUpcomingEpisodes([2, 3, 4].map((n) => markAuto(episode(n))))
    dispatch({ type: 'jumpTo', uid: episode(2).uid })
    seedUpcomingEpisodes([markAuto(episode(5)), markAuto(episode(6))])
    expect(numbers()).toEqual([1, 2, 3, 4, 5, 6])
  })
})
