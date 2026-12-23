import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const redis = vi.hoisted(() => ({ set: vi.fn(), get: vi.fn(), del: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis }))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

import { askStore } from '@party/cache/ask-store'
import { ASK_LIFETIME_SECONDS } from '@party/constants'
import type { StoredAsk } from '@party/schemas'

const ask = {
  id: 'a1',
  userId: 'u1',
  permissions: ['skip'],
  command: { type: 'next' },
  uid: null,
} as unknown as StoredAsk

beforeEach(() => {
  for (const fn of Object.values(redis)) fn.mockReset()
})

describe('askStore', () => {
  it('keeps an ask under its own key with a short life', async () => {
    redis.set.mockResolvedValue('OK')
    await askStore.add('ROOM', ask)
    expect(redis.set).toHaveBeenCalledWith(
      'party:ask:ROOM:a1',
      JSON.stringify(ask),
      'EX',
      ASK_LIFETIME_SECONDS
    )
  })

  it('finds a stored ask and treats missing or corrupt values as gone', async () => {
    redis.get.mockResolvedValueOnce(JSON.stringify(ask))
    expect(await askStore.find('ROOM', 'a1')).toEqual(ask)
    redis.get.mockResolvedValueOnce(null)
    expect(await askStore.find('ROOM', 'a1')).toBeUndefined()
    redis.get.mockResolvedValueOnce('{not json')
    expect(await askStore.find('ROOM', 'a1')).toBeUndefined()
    redis.get.mockResolvedValueOnce(JSON.stringify({ id: 1 }))
    expect(await askStore.find('ROOM', 'a1')).toBeUndefined()
  })

  it('lets only one answer claim the ask', async () => {
    redis.del.mockResolvedValueOnce(1).mockResolvedValueOnce(0)
    expect(await askStore.claim('ROOM', 'a1')).toBe(true)
    expect(await askStore.claim('ROOM', 'a1')).toBe(false)
    expect(redis.del).toHaveBeenCalledWith('party:ask:ROOM:a1')
  })

  it('wraps a failing Redis call in a live-state error', async () => {
    redis.set.mockRejectedValue(new Error('down'))
    redis.get.mockRejectedValue(new Error('down'))
    redis.del.mockRejectedValue(new Error('down'))
    await expect(askStore.add('ROOM', ask)).rejects.toThrow('[ADD_ASK]')
    await expect(askStore.find('ROOM', 'a1')).rejects.toThrow('[FIND_ASK]')
    await expect(askStore.claim('ROOM', 'a1')).rejects.toThrow('[CLAIM_ASK]')
  })
})
