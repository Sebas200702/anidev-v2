/**
 * Caller abort and the time budget shared by the attempts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { runJob } from '@lib/ai/runner'
import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  calls,
  httpError,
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
  name: 'a',
  instructions: 'x',
  inputSchema: z.string(),
  outputSchema: z.object({ title: z.string() }),
  limits: { timeoutMs: 20_000, minAttemptMs: 2_000 },
})
const START = new Date('2026-12-26T10:00:05Z').getTime()
const requests = () =>
  store.get('ai:quota:groq/openai/gpt-oss-120b:requests:day:2026-12-26')?.value
const cooled = () =>
  [...store.keys()].filter((key) => key.startsWith('ai:cooldown:'))
/** A call that takes `ms` of the clock and then fails. */
const slow = (ms: number, status: number) => async () => {
  vi.setSystemTime(Date.now() + ms)
  return httpError(status)()
}
const seen: number[] = []
const executor = (onCall = () => {}) => ({
  estimate: () => ({ inputTokens: 1, outputTokens: 1 }),
  call: async (
    _model: unknown,
    _input: null,
    { timeoutMs }: { timeoutMs: number }
  ) => {
    seen.push(timeoutMs)
    onCall()
    vi.setSystemTime(Date.now() + 5_000)
    return { ok: false as const, usage: {} }
  },
})
const job = { agent: 'a', modality: 'text' as const, input: null }

beforeEach(() => {
  vi.useFakeTimers({ now: START, toFake: ['Date'] })
  resetWorld()
  seen.length = 0
})
afterEach(() => vi.useRealTimers())

describe('abort and budget', () => {
  it('calls nothing when already aborted', async () => {
    const result = await agent.run('y', { signal: AbortSignal.abort() })
    expect(result).toMatchObject({
      error: { reason: 'failed', code: 'aborted' },
    })
    expect(calls).toEqual([])
    expect(requests()).toBeUndefined()
  })

  it('charges an aborted call, cools nothing and stops rotating', async () => {
    const controller = new AbortController()
    behaviours.set('groq', async () => {
      controller.abort()
      throw controller.signal.reason
    })
    const result = await agent.run('y', { signal: controller.signal })
    expect(result).toMatchObject({ error: { code: 'aborted', attempts: 1 } })
    expect(calls).toEqual(['groq'])
    expect(requests()).toBe(1)
    expect(cooled()).toEqual([])
  })

  it('shares the budget between attempts', async () => {
    const result = await runJob(
      { ...job, timeoutMs: 8_000, minAttemptMs: 2_000, budgetMs: 11_000 },
      executor()
    )
    expect(seen).toEqual([8_000, 6_000])
    expect(result).toMatchObject({ error: { code: 'no-time', attempts: 2 } })
  })

  it('tries no more models than the job allows', async () => {
    const result = await runJob({ ...job, maxAttempts: 1 }, executor())
    expect(seen).toHaveLength(1)
    expect(result).toMatchObject({ error: { attempts: 1 } })
  })

  it('starts nothing with less than the minimum left', async () => {
    expect(await agent.run('y', { budgetMs: 1_999 })).toMatchObject({
      error: { code: 'no-time', attempts: 0 },
    })
    behaviours.set('groq', slow(9_000, 500))
    expect(await agent.run('y', { budgetMs: 10_000 })).toMatchObject({
      error: { code: 'no-time', attempts: 1 },
    })
    expect(calls).toEqual(['groq'])
  })

  it('does not cool a model cut short by the budget', async () => {
    delete env.AI_CLOUDFLARE_API_TOKEN
    delete env.AI_OPENROUTER_API_KEY
    behaviours.set('groq', async () => {
      throw new DOMException('timed out', 'TimeoutError')
    })
    await agent.run('y', { budgetMs: 5_000 })
    expect(cooled()).toEqual([])
    await agent.run('y')
    expect(cooled()).toHaveLength(1)
  })
})

describe('timeout cooldown', () => {
  const timesOut = async () => {
    throw new DOMException('timed out', 'TimeoutError')
  }
  const short = defineAgent({
    name: 'short',
    instructions: 'x',
    inputSchema: z.string(),
    outputSchema: z.object({ title: z.string() }),
    limits: { timeoutMs: 1_800 },
  })

  it('rotates past a short attempt without cooling, keeping the charge', async () => {
    behaviours.set('groq', timesOut)
    expect(await short.run('y')).toMatchObject({ ok: true, attempts: 2 })
    expect(cooled()).toEqual([])
    expect(requests()).toBe(1)
  })

  it.each([
    [9_999, 0],
    [10_000, 1],
  ])('after an attempt of %i ms sets %i cooldowns', async (ms, count) => {
    behaviours.set('groq', timesOut)
    const agent = defineAgent({
      name: 'edge',
      instructions: 'x',
      inputSchema: z.string(),
      outputSchema: z.object({ title: z.string() }),
      limits: { timeoutMs: ms },
    })
    await agent.run('y')
    expect(cooled()).toHaveLength(count)
  })
})
