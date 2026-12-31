import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { logger } from '@utils/logger-util'
import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  calls,
  httpError,
  throws,
} from '@lib/ai/__tests__/support/fake-provider'
import { store } from '@lib/ai/__tests__/support/fake-redis'

vi.mock('@config/env', async () => ({
  env: (await import('@lib/ai/__tests__/support/harness')).env,
}))
vi.mock('@lib/cache/client', async () => ({
  redis: (await import('@lib/ai/__tests__/support/fake-redis')).redis,
}))
vi.mock('@lib/ai/providers/model', async () => ({
  createModel: (await import('@lib/ai/__tests__/support/fake-provider'))
    .createModel,
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const agent = defineAgent({
  name: 'headline',
  instructions: 'secret-prompt',
  inputSchema: z.string(),
  outputSchema: z.object({ title: z.string() }),
})
const run = () => agent.run('secret-input')
const START = new Date('2026-12-26T10:00:05Z').getTime()
const coolingMs = (id: string) => {
  const keys = [`ai:cooldown:${id}`, `ai:cooldown:${id}/openai/gpt-oss-120b`]
  const ends = keys.map((key) => store.get(key)?.expiresAt ?? START)
  return Math.max(...ends) - START
}
const used = (unit: string) =>
  store.get(`ai:quota:groq/openai/gpt-oss-120b:${unit}:day:2026-12-26`)?.value
const onlyGroq = () => {
  delete env.AI_CLOUDFLARE_API_TOKEN
  delete env.AI_OPENROUTER_API_KEY
}

beforeEach(() => {
  vi.useFakeTimers({ now: START, toFake: ['Date'] })
  vi.clearAllMocks()
  resetWorld()
})
afterEach(() => vi.useRealTimers())

describe('provider failures', () => {
  it.each([
    [429, { 'retry-after': '120' }, 120_000],
    [429, { 'retry-after': new Date(START + 90_000).toUTCString() }, 90_000],
    [429, {}, 60_000],
    [500, {}, 30_000],
    [408, {}, 30_000],
    [401, {}, 3_600_000],
    [403, {}, 3_600_000],
  ])('cools down after %i %o and rotates', async (status, headers, ms) => {
    behaviours.set('groq', httpError(status, headers))
    expect(await run()).toMatchObject({ ok: true, attempts: 2 })
    expect(coolingMs('groq')).toBe(ms)
    calls.length = 0
    await run()
    expect(calls).not.toContain('groq')
  })

  it('logs an error on 401', async () => {
    behaviours.set('groq', httpError(401))
    await run()
    expect(logger.error).toHaveBeenCalled()
  })

  it('treats a timeout as short cooldown and keeps the estimate', async () => {
    onlyGroq()
    behaviours.set(
      'groq',
      throws(new DOMException('timed out', 'TimeoutError'))
    )
    expect(await run()).toMatchObject({ error: { reason: 'failed' } })
    expect(coolingMs('groq')).toBe(30_000)
    expect(used('requests')).toBe(1)
    expect(used('tokens')).toBeGreaterThan(1000)
  })

  it('releases the reservation when the provider was never reached', async () => {
    onlyGroq()
    const refused = Object.assign(new Error('x'), { code: 'ECONNREFUSED' })
    behaviours.set('groq', throws(new TypeError('fetch', { cause: refused })))
    await run()
    expect(used('requests')).toBe(0)
    expect(used('tokens')).toBe(0)
  })

  it.each([400, 422])('rotates on %i, keeping the charge', async (status) => {
    behaviours.set('groq', httpError(status))
    expect(await run()).toMatchObject({ ok: true, attempts: 2 })
    expect(calls).toEqual(['groq', 'cloudflare'])
    expect(coolingMs('groq')).toBe(0)
    expect(used('requests')).toBe(1)
  })

  it('stops when a second provider also answers 4xx', async () => {
    behaviours.set('groq', httpError(400))
    behaviours.set('cloudflare', httpError(422))
    expect(await run()).toMatchObject({
      ok: false,
      error: { reason: 'failed', code: 'bad-request', attempts: 2 },
    })
    expect(calls).toEqual(['groq', 'cloudflare'])
    expect(coolingMs('cloudflare')).toBe(0)
  })

  it('fails normally when only one provider answers 4xx', async () => {
    onlyGroq()
    behaviours.set('groq', httpError(400))
    expect(await run()).toMatchObject({ error: { code: 'all-failed' } })
  })

  it('tries every provider once, then fails', async () => {
    for (const id of ['groq', 'cloudflare', 'openrouter']) {
      behaviours.set(id, httpError(503))
    }
    expect(await run()).toMatchObject({ error: { reason: 'failed' } })
    // Cloudflare has three text models.
    const cloudflare = Array.from({ length: 3 }, () => 'cloudflare')
    expect(calls).toEqual(['groq', ...cloudflare, 'openrouter'])
    calls.length = 0
    expect(await run()).toMatchObject({ error: { reason: 'exhausted' } })
    expect(calls).toEqual([])
  })

  it('is exhausted when every provider answers 429', async () => {
    onlyGroq()
    behaviours.set('groq', httpError(429))
    expect(await run()).toMatchObject({ error: { reason: 'exhausted' } })
  })
})
