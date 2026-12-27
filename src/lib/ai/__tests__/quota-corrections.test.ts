import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { release, reserve, settle } from '@lib/ai/quota'
import type { QuotaLimit } from '@lib/ai/types'
import { resetWorld } from './support/harness'
import { store } from './support/fake-redis'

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
beforeEach(() => {
  resetWorld()
  vi.useFakeTimers({ now: new Date('2026-12-26T10:00:05Z') })
})
afterEach(() => vi.useRealTimers())

describe('quota corrections', () => {
  it('corrects a reservation only once', async () => {
    const tokens = account({ unit: 'tokens', window: 'day', max: 1000 })
    const first = await reserve(tokens, usage(100, 400))
    await reserve(tokens, usage(100, 400))
    if (first) {
      await release(first)
      await release(first)
      await settle(first, usage(1, 1))
    }
    expect(store.get('ai:quota:acme:tokens:day:2026-12-26')?.value).toBe(500)
  })

  it('settles the window it reserved, not the current one', async () => {
    const tokens = account({ unit: 'tokens', window: 'day', max: 1000 })
    const old = await reserve(tokens, usage(100, 400))
    vi.setSystemTime(new Date('2026-12-27T00:00:01Z'))
    await reserve(tokens, usage(100, 100))
    if (old) await settle(old, usage(10, 10))
    expect(store.get('ai:quota:acme:tokens:day:2026-12-26')?.value).toBe(20)
    expect(store.get('ai:quota:acme:tokens:day:2026-12-27')?.value).toBe(200)
  })
})
