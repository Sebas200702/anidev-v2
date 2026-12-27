import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reserve } from '@lib/ai/quota'
import type { QuotaLimit } from '@lib/ai/types'
import { resetWorld } from './support/harness'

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

describe('quota windows and units', () => {
  it.each([
    ['hour', '2026-12-26T10:59:59Z', '2026-12-26T11:00:00Z'],
    ['month', '2026-12-31T23:59:59Z', '2027-01-01T00:00:00Z'],
  ] as const)('keeps a %s window', async (window, inside, after) => {
    const one = account({ unit: 'requests', window, max: 1 })
    await reserve(one, usage(1, 1))
    vi.setSystemTime(new Date(inside))
    expect(await reserve(one, usage(1, 1))).toBeNull()
    vi.setSystemTime(new Date(after))
    expect(await reserve(one, usage(1, 1))).not.toBeNull()
  })

  it('resets at midnight of the provider time zone', async () => {
    const pacific = {
      ...account({ unit: 'requests', window: 'day', max: 1 }),
      timeZone: 'America/Los_Angeles',
    }
    await reserve(pacific, usage(1, 1))
    vi.setSystemTime(new Date('2026-12-27T07:59:59Z'))
    expect(await reserve(pacific, usage(1, 1))).toBeNull()
    vi.setSystemTime(new Date('2026-12-27T08:00:00Z'))
    expect(await reserve(pacific, usage(1, 1))).not.toBeNull()
  })

  it.each(['images', 'characters', 'audioSeconds'])(
    'meters %s by name',
    async (unit) => {
      const one = account({ unit, window: 'day', max: 10 })
      expect(await reserve(one, { [unit]: 10 })).not.toBeNull()
      expect(await reserve(one, { [unit]: 1 })).toBeNull()
    }
  )

  it('refuses a provider unit the model has no rate for', async () => {
    const one = account({ unit: 'neurons', window: 'day', max: 10 })
    expect(await reserve(one, usage(1, 1))).toBeNull()
  })
})
