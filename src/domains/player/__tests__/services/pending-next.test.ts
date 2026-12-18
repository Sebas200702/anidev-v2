/**
 * @module domains/player/__tests__/services/pending-next
 */
import {
  cancelPendingNext,
  getPendingNext,
  playPendingNext,
  setPendingNext,
} from '@player/services/queue-end/pending'
import { createEpisodeQueueItem } from '@player/utils/queue-add'
import { afterEach, describe, expect, it, vi } from 'vitest'

const notice = (send = vi.fn()) => ({
  kind: 'episode' as const,
  title: 'Season 2',
  items: [createEpisodeQueueItem({ malId: 9, number: 1, animeTitle: 'S2' })],
  send,
})

afterEach(cancelPendingNext)

describe('pending next season', () => {
  it('holds the notice and queues nothing until the viewer decides', () => {
    const send = vi.fn()
    setPendingNext(notice(send))
    expect(getPendingNext()?.title).toBe('Season 2')
    expect(send).not.toHaveBeenCalled()
  })

  it('Play now queues episode 1 as automatic and plays it', () => {
    const send = vi.fn()
    setPendingNext(notice(send))
    playPendingNext()
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      type: 'enqueueMany',
      items: [{ origin: 'auto', payload: { malId: 9, number: 1 } }],
    })
    expect(send.mock.calls[1]?.[0]).toEqual({ type: 'next', reason: 'user' })
    expect(getPendingNext()).toBeUndefined()
  })

  it('Cancel queues nothing and clears the notice', () => {
    const send = vi.fn()
    setPendingNext(notice(send))
    cancelPendingNext()
    expect(send).not.toHaveBeenCalled()
    expect(getPendingNext()).toBeUndefined()
  })

  it('plays only once however often it is asked', () => {
    const send = vi.fn()
    setPendingNext(notice(send))
    playPendingNext()
    playPendingNext()
    expect(send).toHaveBeenCalledTimes(2)
  })
})
