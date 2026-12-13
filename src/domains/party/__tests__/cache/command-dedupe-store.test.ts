import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const redis = vi.hoisted(() => ({ set: vi.fn(), get: vi.fn(), del: vi.fn() }))
vi.mock('@lib/cache', () => ({ redis }))

import { COMMAND_DEDUPE_TTL_SECONDS } from '@party/constants'
import { commandDedupeStore } from '@party/cache/command-dedupe'

const KEY = 'party:room:ABCD2345:command:cmd-1'

beforeEach(() => {
  redis.set.mockReset()
  redis.get.mockReset()
  redis.del.mockReset()
})

describe('commandDedupeStore', () => {
  it('reserves a command id atomically with a TTL', async () => {
    redis.set.mockResolvedValue('OK')

    expect(await commandDedupeStore.reserve('ABCD2345', 'cmd-1')).toBe(true)
    expect(redis.set).toHaveBeenCalledWith(
      KEY,
      'pending',
      'EX',
      COMMAND_DEDUPE_TTL_SECONDS,
      'NX'
    )
  })

  it('reports an already reserved id', async () => {
    redis.set.mockResolvedValue(null)
    expect(await commandDedupeStore.reserve('ABCD2345', 'cmd-1')).toBe(false)
  })

  it('stores the acknowledgement and reads it back', async () => {
    redis.set.mockResolvedValue('OK')
    await commandDedupeStore.complete('ABCD2345', 'cmd-1', { revision: 9 })
    expect(redis.set).toHaveBeenCalledWith(
      KEY,
      JSON.stringify({ revision: 9 }),
      'EX',
      COMMAND_DEDUPE_TTL_SECONDS
    )

    redis.get.mockResolvedValue(JSON.stringify({ revision: 9 }))
    expect(await commandDedupeStore.find('ABCD2345', 'cmd-1')).toEqual({
      revision: 9,
    })
  })

  it('reads a reservation still in flight as pending', async () => {
    redis.get.mockResolvedValue('pending')
    expect(await commandDedupeStore.find('ABCD2345', 'cmd-1')).toBe('pending')
  })

  it('reads nothing as undefined', async () => {
    redis.get.mockResolvedValue(null)
    expect(await commandDedupeStore.find('ABCD2345', 'cmd-1')).toBeUndefined()
  })

  it('releases a reservation', async () => {
    redis.del.mockResolvedValue(1)
    await commandDedupeStore.release('ABCD2345', 'cmd-1')
    expect(redis.del).toHaveBeenCalledWith(KEY)
  })

  it('surfaces Redis failures as a 503', async () => {
    redis.set.mockRejectedValue(new Error('down'))
    await expect(
      commandDedupeStore.reserve('ABCD2345', 'cmd-1')
    ).rejects.toMatchObject({ code: 'CACHE_ERROR' })
  })
})
