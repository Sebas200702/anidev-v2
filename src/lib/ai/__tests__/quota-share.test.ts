/**
 * An agent may be held to a share of the day and month limits.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type QuotaTarget, remainingShare, reserve } from '@lib/ai/quota'
import { resetWorld } from './support/harness'

vi.mock('@config/env', async () => ({
  env: (await import('./support/harness')).env,
}))
vi.mock('@lib/cache/client', async () => ({
  redis: (await import('./support/fake-redis')).redis,
}))

const account = (window: 'minute' | 'hour' | 'day' | 'month'): QuotaTarget => ({
  provider: 'p',
  model: 'm',
  limits: [{ unit: 'requests', window, max: 10 }],
  modelLimits: [],
})
const take = async (target: QuotaTarget, share?: number) => {
  let count = 0
  while (await reserve(target, {}, share)) count += 1
  return count
}

beforeEach(() => {
  vi.useFakeTimers({
    now: new Date('2026-12-26T10:00:05Z'),
    toFake: ['Date'],
  })
  resetWorld()
})
afterEach(() => vi.useRealTimers())

describe('quota share', () => {
  it.each(['day', 'month'] as const)(
    'lowers the %s limit and leaves the rest to others',
    async (window) => {
      expect(await take(account(window), 0.6)).toBe(6)
      expect(await take(account(window))).toBe(4)
    }
  )

  it.each(['minute', 'hour'] as const)('keeps the %s limit', async (window) => {
    expect(await take(account(window), 0.6)).toBe(10)
  })

  it('lowers model limits too', async () => {
    const target = {
      ...account('day'),
      limits: [],
      modelLimits: account('day').limits,
    }
    expect(await take(target, 0.6)).toBe(6)
  })

  it('shows selection the lowered limit', async () => {
    const target = account('day')
    for (let i = 0; i < 3; i += 1) await reserve(target, {})
    expect(await remainingShare(target, 0.6)).toBe(0.5)
    expect(await remainingShare(target)).toBe(0.7)
    expect(await remainingShare(account('day'), 0.05)).toBe(0)
  })
})
