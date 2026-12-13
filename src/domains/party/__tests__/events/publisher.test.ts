import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const redis = vi.hoisted(() => ({ publish: vi.fn() }))
vi.mock('@lib/cache', () => ({ redis }))

import { publishPartyEvent } from '@party/events/publisher'

beforeEach(() => {
  redis.publish.mockReset()
})

describe('publishPartyEvent', () => {
  it('publishes the event as JSON on the room channel', async () => {
    redis.publish.mockResolvedValue(2)
    const event = {
      type: 'members' as const,
      revision: 7,
      data: { joined: 'u1' },
    }

    await publishPartyEvent('PUB00001', event)

    expect(redis.publish).toHaveBeenCalledWith(
      'party:room:PUB00001:events',
      JSON.stringify(event)
    )
  })

  it('surfaces a failed publish instead of dropping the event', async () => {
    redis.publish.mockRejectedValue(new Error('down'))

    await expect(
      publishPartyEvent('PUB00001', { type: 'closed', data: null })
    ).rejects.toMatchObject({ code: 'CACHE_ERROR' })
  })
})
