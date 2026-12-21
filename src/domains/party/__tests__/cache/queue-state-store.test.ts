import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const redis = await vi.hoisted(async () =>
  (await import('@/test-utils/state-redis-mock')).createStateRedisMock()
)
vi.mock('@lib/cache', () => ({ redis }))

import { ROOM_STATE_TTL_SECONDS } from '@party/constants'
import { queueStateStore } from '@party/cache/queue-state'

const KEY = 'party:room:ABCD2345:queue'
const item = {
  uid: 'a',
  kind: 'music' as const,
  resourceId: 'music:1',
  title: 'A',
  payload: {},
}
const queue = { items: { a: item }, order: ['a'] }

beforeEach(() => {
  for (const fn of Object.values(redis)) fn.mockReset()
})

describe('queueStateStore', () => {
  it('writes JSON under the room key with the room-state TTL', async () => {
    redis.set.mockResolvedValue('OK')
    await queueStateStore.set('ABCD2345', queue)
    expect(redis.set).toHaveBeenCalledWith(
      KEY,
      JSON.stringify(queue),
      'EX',
      ROOM_STATE_TTL_SECONDS
    )
  })

  it('reads back a stored queue', async () => {
    redis.get.mockResolvedValue(JSON.stringify(queue))
    expect(await queueStateStore.get('ABCD2345')).toEqual(queue)
  })

  it('reads nothing as an empty queue', async () => {
    redis.get.mockResolvedValue(null)
    expect(await queueStateStore.get('ABCD2345')).toEqual({
      items: {},
      order: [],
    })
  })

  it('treats corrupt, foreign or inconsistent payloads as an empty queue', async () => {
    for (const raw of [
      'not json',
      JSON.stringify({ items: 1 }),
      JSON.stringify({ items: {}, order: ['ghost'] }),
      JSON.stringify({ items: { a: item }, order: ['a', 'a'] }),
    ]) {
      redis.get.mockResolvedValue(raw)
      expect(await queueStateStore.get('ABCD2345')).toEqual({
        items: {},
        order: [],
      })
    }
  })

  it('clears the key and refreshes its expiry', async () => {
    redis.del.mockResolvedValue(1)
    await queueStateStore.clear('ABCD2345')
    expect(redis.del).toHaveBeenCalledWith(KEY)

    redis.expire.mockResolvedValue(1)
    await queueStateStore.touch('ABCD2345')
    expect(redis.expire).toHaveBeenCalledWith(KEY, ROOM_STATE_TTL_SECONDS)
  })

  it('surfaces Redis failures as a 503', async () => {
    redis.get.mockRejectedValue(new Error('down'))
    await expect(queueStateStore.get('ABCD2345')).rejects.toMatchObject({
      code: 'CACHE_ERROR',
    })
    redis.set.mockRejectedValue(new Error('down'))
    await expect(queueStateStore.set('ABCD2345', queue)).rejects.toMatchObject({
      code: 'CACHE_ERROR',
    })
  })
})
