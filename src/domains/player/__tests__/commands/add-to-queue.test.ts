/**
 * Unit tests for the add-to-queue command.
 *
 * @module domains/player/__tests__/commands/add-to-queue
 */
import { addToQueue, resetTransport } from '@player/commands'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { createEpisodeQueueItem } from '@player/utils/queue-add'
import { beforeEach, describe, expect, it } from 'vitest'

const episode = (number: number) =>
  createEpisodeQueueItem({ malId: 21, number, animeTitle: 'One Piece' })

describe('addToQueue', () => {
  beforeEach(() => {
    resetTransport()
    playerStore.setState(createInitialState(), true)
  })

  it('appends the items and reports how many were new', () => {
    expect(addToQueue([episode(1), episode(2)])).toBe(2)
    expect(addToQueue([episode(2), episode(3)])).toBe(1)
    const { queue } = playerStore.getState()
    expect(queue.order).toEqual([
      'episode:21:1',
      'episode:21:2',
      'episode:21:3',
    ])
  })

  it('does nothing for an empty or already queued list', () => {
    addToQueue([episode(1)])
    const before = playerStore.getState().queue.revision
    expect(addToQueue([])).toBe(0)
    expect(addToQueue([episode(1)])).toBe(0)
    expect(playerStore.getState().queue.revision).toBe(before)
  })
})
