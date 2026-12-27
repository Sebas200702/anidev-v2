import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { release, remainingShare, reserve, settle } from '@lib/ai/quota'
import type { QuotaLimit } from '@lib/ai/types'
import { resetWorld } from './support/harness'
import { state, store } from './support/fake-redis'

vi.mock('@lib/cache/client', async () => ({
  redis: (await import('./support/fake-redis')).redis,
}))

const account = (...limits: QuotaLimit[]) => ({
  provider: 'acme',
  model: 'm',
  limits,
  modelLimits: [] as QuotaLimit[],
})
const usage = (inputTokens: number, outputTokens: number) => ({
  inputTokens,
  outputTokens,
})
const values = () =>
  [...store]
    .filter(([key]) => !key.startsWith('ai:quota:done:'))
    .map(([, { value }]) => value)

beforeEach(() => {
  resetWorld()
  vi.useFakeTimers({ now: new Date('2026-12-26T10:00:05Z') })
})
afterEach(() => vi.useRealTimers())

describe('quota ledger', () => {
  it('refuses past the minute limit and recovers the next minute', async () => {
    const one = account({ unit: 'requests', window: 'minute', max: 1 })
    expect(await reserve(one, usage(1, 1))).not.toBeNull()
    expect(await reserve(one, usage(1, 1))).toBeNull()
    vi.setSystemTime(new Date('2026-12-26T10:01:00Z'))
    expect(await reserve(one, usage(1, 1))).not.toBeNull()
  })

  it('resets the day limit at 00:00 UTC', async () => {
    const one = account({ unit: 'requests', window: 'day', max: 1 })
    await reserve(one, usage(1, 1))
    vi.setSystemTime(new Date('2026-12-26T23:59:59Z'))
    expect(await reserve(one, usage(1, 1))).toBeNull()
    vi.setSystemTime(new Date('2026-12-27T00:00:00Z'))
    expect(await reserve(one, usage(1, 1))).not.toBeNull()
  })

  it('changes no counter when one limit refuses', async () => {
    const both = account(
      { unit: 'requests', window: 'day', max: 10 },
      { unit: 'tokens', window: 'day', max: 100 }
    )
    expect(await reserve(both, usage(90, 20))).toBeNull()
    expect(values()).toEqual([])
  })

  it('converts tokens to neurons, rounding up', async () => {
    const cloud = {
      ...account({ unit: 'neurons', window: 'day', max: 10_000 }),
      rates: { neurons: { inputTokens: 9091, outputTokens: 27_273 } },
    }
    await reserve(cloud, usage(1_000_000, 0))
    expect(values()).toEqual([9091])
    store.clear()
    await reserve(cloud, usage(1, 1))
    expect(values()).toEqual([1])
  })

  it('corrects to real usage and releases', async () => {
    const tokens = account({ unit: 'tokens', window: 'day', max: 1000 })
    const first = await reserve(tokens, usage(100, 400))
    if (first) await settle(first, usage(120, 30))
    expect(values()).toEqual([150])
    const second = await reserve(tokens, usage(100, 100))
    if (second) await release(second)
    expect(values()).toEqual([150])
  })

  it('reports the tightest remaining day share', async () => {
    const both = account(
      { unit: 'requests', window: 'day', max: 10 },
      { unit: 'tokens', window: 'day', max: 100 },
      { unit: 'requests', window: 'minute', max: 1 }
    )
    await reserve(both, usage(40, 10))
    expect(await remainingShare(both)).toBe(0.5)
  })

  it('stops at the limit when reservations are queued together', async () => {
    const five = account({ unit: 'requests', window: 'day', max: 5 })
    const all = await Promise.all(
      Array.from({ length: 20 }, () => reserve(five, usage(1, 1)))
    )
    expect(all.filter(Boolean)).toHaveLength(5)
  })

  it('charges account and model limits together or not at all', async () => {
    const shared: QuotaLimit = { unit: 'requests', window: 'day', max: 3 }
    const own: QuotaLimit = { unit: 'requests', window: 'day', max: 1 }
    const model = (name: string) => ({
      ...account(shared),
      model: name,
      modelLimits: [own],
    })
    await reserve(model('a'), usage(1, 1))
    expect(await reserve(model('a'), usage(1, 1))).toBeNull()
    expect(store.get('ai:quota:acme:requests:day:2026-12-26')?.value).toBe(1)
    await reserve(model('b'), usage(1, 1))
    await reserve(model('c'), usage(1, 1))
    expect(await reserve(model('d'), usage(1, 1))).toBeNull()
    expect(store.has('ai:quota:acme/d:requests:day:2026-12-26')).toBe(false)
  })

  it('shares an account unit across modalities', async () => {
    const cloud = account({ unit: 'neurons', window: 'day', max: 10 })
    const text = {
      ...cloud,
      rates: { neurons: { inputTokens: 1_000_000 } },
    }
    const image = {
      ...cloud,
      model: 'img',
      rates: { neurons: { images: 8_000_000 } },
    }
    expect(await reserve(text, usage(3, 0))).not.toBeNull()
    expect(await reserve(image, { images: 1 })).toBeNull()
  })

  it('rejects when Dragonfly is down', async () => {
    state.isDown = true
    const one = account({ unit: 'requests', window: 'day', max: 1 })
    await expect(reserve(one, usage(1, 1))).rejects.toThrow()
  })
})
