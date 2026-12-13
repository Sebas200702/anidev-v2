/**
 * Integration tests for the playback state store against a real Dragonfly.
 *
 * @module domains/party/__tests__/cache/playback-state.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set and `REDIS_URL` points at a
 * reachable Redis-compatible server. Uses the reserved room code `PARTYIT01`
 * and removes it in `afterAll`.
 */
import { afterAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const CODE = 'PARTYIT01'

describe.skipIf(!enabled)('playback state store (integration)', () => {
  const load = async () => {
    await import('dotenv/config')
    const { playbackStateStore } = await import('@party/cache/playback-state')
    const { redis } = await import('@lib/cache')
    return { playbackStateStore, redis }
  }

  afterAll(async () => {
    const { redis } = await load()
    await redis.del(`party:room:${CODE}:playback`)
    redis.disconnect()
  })

  it('round-trips a state and gives the key an idle expiry', async () => {
    const { playbackStateStore, redis } = await load()
    const state = {
      uid: 'item-1',
      status: 'playing',
      positionAt: { position: 42.5, wallClock: 1_800_000_000_000 },
      rate: 1,
    }

    await playbackStateStore.set(CODE, state)

    expect(await playbackStateStore.get(CODE)).toEqual(state)
    const ttl = await redis.ttl(`party:room:${CODE}:playback`)
    expect(ttl).toBeGreaterThan(0)
    expect(ttl).toBeLessThanOrEqual(21_600)
  })

  it('overwrites the previous state and clears it', async () => {
    const { playbackStateStore } = await load()
    await playbackStateStore.set(CODE, {
      uid: null,
      status: 'idle',
      positionAt: { position: 0, wallClock: 1 },
      rate: 1,
    })
    expect((await playbackStateStore.get(CODE))?.status).toBe('idle')

    await playbackStateStore.clear(CODE)

    expect(await playbackStateStore.get(CODE)).toBeUndefined()
  })
})
