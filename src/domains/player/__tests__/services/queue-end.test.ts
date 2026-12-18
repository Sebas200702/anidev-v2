/**
 * @module domains/player/__tests__/services/queue-end
 */
import { runQueueEnd } from '@player/services/queue-end'
import { createEpisodeQueueItem } from '@player/utils/queue-add'
import { describe, expect, it, vi } from 'vitest'
import { makeItem } from '../helpers/queue'

const setup = (body: unknown = undefined) => {
  const send = vi.fn()
  const fetchJson = vi.fn(async () => body)
  return { send, fetchJson, deps: { send, fetchJson } as never }
}

describe('when nothing is left', () => {
  it('stops: nothing is sent', async () => {
    const { send, deps } = setup()
    expect(await runQueueEnd('stop', makeItem('a'), deps)).toBe(false)
    expect(send).not.toHaveBeenCalled()
  })

  it('starts again by going on to the first item', async () => {
    const { send, deps } = setup()
    expect(await runQueueEnd('restart', makeItem('a'), deps)).toBe(true)
    expect(send).toHaveBeenCalledWith({
      type: 'next',
      reason: 'ended',
      wrap: true,
    })
  })

  it('queues similar songs after a song and goes on to the first', async () => {
    const { send, fetchJson, deps } = setup({
      data: { items: [{ musicId: 7, title: 'Gurenge' }] },
    })
    expect(await runQueueEnd('similar', makeItem('a'), deps)).toBe(true)
    expect(fetchJson).toHaveBeenCalledWith(
      '/api/user/queue/similar?kind=music&id=1'
    )
    const [enqueue, next] = send.mock.calls.map(([command]) => command)
    expect(enqueue.type).toBe('enqueueMany')
    expect(enqueue.items[0]).toMatchObject({
      kind: 'music',
      title: 'Gurenge',
      origin: 'auto',
      payload: { musicId: 7 },
    })
    expect(next).toEqual({ type: 'next', reason: 'user' })
  })

  it('queues the first episode of a similar anime after an episode', async () => {
    const { send, fetchJson, deps } = setup({
      data: { items: [{ malId: 9, title: 'Naruto' }] },
    })
    const episode = createEpisodeQueueItem({
      malId: 5,
      number: 12,
      animeTitle: 'Bleach',
    })
    expect(await runQueueEnd('similar', episode, deps)).toBe(true)
    expect(fetchJson).toHaveBeenCalledWith(
      '/api/user/queue/similar?kind=anime&id=5'
    )
    expect(send.mock.calls[0]?.[0].items[0]).toMatchObject({
      kind: 'episode',
      resourceId: 'episode:9:1',
      payload: { malId: 9, number: 1 },
    })
  })

  it('stops when there is nothing similar or the answer fails', async () => {
    const empty = setup({ data: { items: [] } })
    expect(await runQueueEnd('similar', makeItem('a'), empty.deps)).toBe(false)
    expect(empty.send).not.toHaveBeenCalled()
    const failing = setup()
    failing.fetchJson.mockRejectedValue(new Error('offline'))
    expect(await runQueueEnd('similar', makeItem('a'), failing.deps)).toBe(
      false
    )
  })
})
