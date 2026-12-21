import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const redis = await vi.hoisted(async () =>
  (await import('@/test-utils/state-redis-mock')).createStateRedisMock()
)
vi.mock('@lib/cache', () => ({ redis }))

import { ROOM_STATE_TTL_SECONDS } from '@party/constants'
import { playbackStateStore } from '@party/cache/playback-state'

const state = {
  uid: 'item-1',
  status: 'playing',
  positionAt: { position: 3, wallClock: 1_800_000_000_000 },
  rate: 1,
}

beforeEach(() => {
  redis.get.mockReset()
  redis.set.mockReset()
  redis.del.mockReset()
  redis.expire.mockReset()
})

describe('playbackStateStore', () => {
  it('writes the state as JSON under the room key with the idle TTL', async () => {
    redis.set.mockResolvedValue('OK')

    await playbackStateStore.set('ABCD2345', state)

    expect(redis.set).toHaveBeenCalledWith(
      'party:room:ABCD2345:playback',
      JSON.stringify(state),
      'EX',
      ROOM_STATE_TTL_SECONDS
    )
  })

  it('reads back a stored state', async () => {
    redis.get.mockResolvedValue(JSON.stringify(state))

    expect(await playbackStateStore.get('ABCD2345')).toEqual(state)
    expect(redis.get).toHaveBeenCalledWith('party:room:ABCD2345:playback')
  })

  it('returns undefined when nothing is stored', async () => {
    redis.get.mockResolvedValue(null)

    expect(await playbackStateStore.get('ABCD2345')).toBeUndefined()
  })

  it('treats a corrupt or foreign payload as absent', async () => {
    redis.get.mockResolvedValue('not json')
    expect(await playbackStateStore.get('ABCD2345')).toBeUndefined()

    redis.get.mockResolvedValue(JSON.stringify({ uid: 1 }))
    expect(await playbackStateStore.get('ABCD2345')).toBeUndefined()
  })

  it('deletes the room key', async () => {
    redis.del.mockResolvedValue(1)

    await playbackStateStore.clear('ABCD2345')

    expect(redis.del).toHaveBeenCalledWith('party:room:ABCD2345:playback')
  })

  it('refreshes the expiry of a room that is alive but quiet', async () => {
    redis.expire.mockResolvedValue(1)

    await playbackStateStore.touch('ABCD2345')

    expect(redis.expire).toHaveBeenCalledWith(
      'party:room:ABCD2345:playback',
      ROOM_STATE_TTL_SECONDS
    )
  })

  it('surfaces a failed write instead of silently losing sync', async () => {
    redis.set.mockRejectedValue(new Error('connection refused'))

    await expect(
      playbackStateStore.set('ABCD2345', state)
    ).rejects.toMatchObject({ code: 'CACHE_ERROR' })
  })

  it('surfaces a failed read instead of reporting an empty room', async () => {
    redis.get.mockRejectedValue(new Error('connection refused'))

    await expect(playbackStateStore.get('ABCD2345')).rejects.toMatchObject({
      code: 'CACHE_ERROR',
    })
  })
})
