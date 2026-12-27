/**
 * The quota and cooldown Lua scripts against a real Dragonfly.
 */
import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { coolDown, isCoolingDown } from '@lib/ai/cooldown'
import { release, remainingShare, reserve, settle } from '@lib/ai/quota'
import { redis } from '@lib/cache/client'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const enabled = !!process.env.RUN_DB_TESTS
const id = `it-${randomUUID()}`
const account = {
  provider: id,
  model: 'm',
  modelLimits: [{ unit: 'requests', window: 'month', max: 100 }],
  limits: [
    { unit: 'requests', window: 'day', max: 5 },
    { unit: 'tokens', window: 'day', max: 1000 },
  ],
} as const
const month = () =>
  redis.get(`ai:quota:${id}/m:requests:month:${day.slice(0, 7)}`)
const usage = { inputTokens: 50, outputTokens: 50 }
const day = new Date().toISOString().slice(0, 10)
const read = async (unit: string) =>
  Number(await redis.get(`ai:quota:${id}:${unit}:day:${day}`))

describe.skipIf(!enabled)('AI quota on Dragonfly', () => {
  afterAll(async () => {
    const keys = await redis.keys(`ai:*${id}*`)
    if (keys.length) await redis.del(...keys)
  })

  it('reserves atomically under concurrency', async () => {
    const all = await Promise.all(
      Array.from({ length: 20 }, () => reserve(account, usage))
    )
    const granted = all.filter((r) => r !== null)
    expect(granted).toHaveLength(5)
    expect(await read('requests')).toBe(5)
    expect(await read('tokens')).toBe(500)
    expect(await month()).toBe('5')

    await settle(granted[0], { inputTokens: 10, outputTokens: 10 })
    expect(await read('tokens')).toBe(420)
    await release(granted[1])
    expect(await read('requests')).toBe(4)
    expect(await remainingShare(account)).toBeCloseTo(0.2)
  })

  it('leaves every counter alone when one limit refuses', async () => {
    const before = await read('requests')
    expect(
      await reserve(account, { inputTokens: 5000, outputTokens: 0 })
    ).toBeNull()
    expect(await read('requests')).toBe(before)
  })

  it('corrects once and never recreates an expired counter', async () => {
    const other = { ...account, model: 'n' }
    const own = `ai:quota:${id}/n:requests:month:${day.slice(0, 7)}`
    await redis.del(`ai:quota:${id}:requests:day:${day}`)
    const reservation = await reserve(other, usage)
    if (!reservation) throw new Error('refused')
    await redis.del(own)
    const before = await read('tokens')
    await settle(reservation, { inputTokens: 10, outputTokens: 10 })
    await release(reservation)
    expect(await redis.exists(own)).toBe(0)
    expect(await read('tokens')).toBe(before - 80)
  })

  it('only extends a cooldown', async () => {
    await coolDown(id, 60_000)
    await coolDown(id, 1_000)
    expect(await isCoolingDown(id)).toBe(true)
    expect(await redis.pttl(`ai:cooldown:${id}`)).toBeGreaterThan(30_000)
  })
})
