/**
 * @module domains/player/__tests__/services/queue-families
 */
import { createQueueState } from '@player/services/queue'
import { createQueueFamilies } from '@player/services/queue-families'
import type { MediaItem, PlayerCommand } from '@player/types'
import { expect, it } from 'vitest'

const item = (kind: string, id: number) =>
  ({
    uid: `${kind}${id}`,
    kind,
    resourceId: `${kind}:${id}`,
    payload: { malId: 1, musicId: id },
  }) as unknown as MediaItem
const command = (body: object) => body as PlayerCommand

it('keeps the queue of each kind', () => {
  const apply = createQueueFamilies()
  const play = (target: MediaItem) => command({ type: 'playNow', item: target })
  let queue = apply(createQueueState(), play(item('episode', 1)))
  const songs = command({
    type: 'enqueueMany',
    items: [item('music', 1), item('music', 3)],
  })
  expect(apply(queue, songs)).toBe(queue)
  queue = apply(queue, play(item('music', 2)))
  expect(queue.order).toEqual(expect.arrayContaining(['music2', 'music3']))
  expect(queue.order).not.toContain('episode1')
  queue = apply(queue, play(item('episode', 2)))
  expect(queue.order.every((uid) => uid.startsWith('episode'))).toBe(true)
})
