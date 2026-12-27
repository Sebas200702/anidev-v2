/**
 * Failures that must not end, or wrongly label, a run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { RESERVE_SCRIPT } from '@lib/ai/quota'
import { runJob } from '@lib/ai/runner'
import { logger } from '@utils/logger-util'
import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  calls,
  httpError,
  reply,
} from '@lib/ai/__tests__/support/fake-provider'
import { redis, state, store } from '@lib/ai/__tests__/support/fake-redis'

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

const define = (
  outputSchema: z.ZodType = z.object({ title: z.string() }),
  inputSchema: z.ZodType<unknown, string> = z.string()
) => defineAgent({ name: 'a', instructions: 'x', inputSchema, outputSchema })
const START = new Date('2026-12-26T10:00:05Z').getTime()
const cooled = () =>
  [...store].filter(([key]) => key.startsWith('ai:cooldown:'))
const charged = () =>
  [...store].filter(([key, { value }]) => key.startsWith('ai:quota:g') && value)
const boom = () => {
  throw new RangeError('secret-detail')
}
const job = { agent: 'a', modality: 'text' as const, input: null }

beforeEach(() => {
  vi.useFakeTimers({ now: START, toFake: ['Date'] })
  vi.clearAllMocks()
  resetWorld()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('provider answers', () => {
  const body = '{"error":{"code":"json_validate_failed","message":"m"}}'

  it('rotates on a JSON mismatch reported as 400, counting tokens', async () => {
    behaviours.set('groq', httpError(400, {}, body))
    expect(await define().run('y')).toMatchObject({ ok: true, attempts: 2 })
    expect(cooled()).toEqual([])
    expect(charged().length).toBe(4)
  })

  it('knows the code only for providers that declare it', async () => {
    delete env.AI_GROQ_API_KEY
    delete env.AI_OPENROUTER_API_KEY
    behaviours.set('cloudflare', httpError(400, {}, body))
    expect(await define().run('y')).toMatchObject({
      error: { code: 'all-failed' },
    })
  })

  it.each([402, 404])('cools the model for long on %i', async (status) => {
    behaviours.set('groq', httpError(status))
    expect(await define().run('y')).toMatchObject({ ok: true, attempts: 2 })
    expect(cooled()).toEqual([
      [
        'ai:cooldown:groq/openai/gpt-oss-120b',
        { value: 1, expiresAt: START + 3_600_000 },
      ],
    ])
  })

  it('rotates on 413 without cooldown', async () => {
    behaviours.set('groq', httpError(413))
    expect(await define().run('y')).toMatchObject({ ok: true, attempts: 2 })
    expect(cooled()).toEqual([])
  })
})

describe('schemas that throw', () => {
  it('returns invalid input', async () => {
    const agent = define(z.string(), z.string().transform(boom))
    expect(await agent.run('y')).toMatchObject({
      error: { code: 'invalid-input' },
    })
  })

  it.each(['refine', 'transform'])(
    'rotates past an output %s that throws, without cooldown',
    async (kind) => {
      const text = z.string()
      const title = kind === 'refine' ? text.refine(boom) : text.transform(boom)
      for (const id of ['groq', 'cloudflare', 'openrouter']) {
        behaviours.set(id, reply('{"title":"t"}'))
      }
      const result = await define(z.object({ title })).run('y')
      expect(result).toMatchObject({ error: { code: 'all-failed' } })
      expect(calls).toHaveLength(3)
      expect(cooled()).toEqual([])
    }
  )
})

describe('internal and store failures', () => {
  it('reports an internal error as such, logging its name only', async () => {
    const result = await runJob(job, { estimate: boom, call: vi.fn() })
    expect(result).toMatchObject({ error: { code: 'internal' } })
    expect(vi.mocked(logger.error).mock.calls).toEqual([
      [{ agent: 'a', error: 'RangeError' }, 'AI run failed'],
    ])
  })

  it('keeps the attempts made when the store then fails', async () => {
    behaviours.set('groq', async () => {
      state.isDown = true
      return httpError(500)()
    })
    expect(await define().run('y')).toMatchObject({
      error: { code: 'quota-store', attempts: 1 },
    })
  })

  it('releases when reserving used up the minimum time', async () => {
    const run = redis.eval
    vi.spyOn(redis, 'eval').mockImplementation(async (script, ...rest) => {
      const answer = await run(script, ...rest)
      if (script === RESERVE_SCRIPT) vi.setSystemTime(Date.now() + 2_000)
      return answer
    })
    expect(await define().run('y', { budgetMs: 4_000 })).toMatchObject({
      error: { code: 'no-time', attempts: 0 },
    })
    expect(calls).toEqual([])
    expect(charged()).toEqual([])
  })
})

describe('rotated 4xx', () => {
  it.each([400, 402, 404, 413, 422])(
    'warns about %i with names and status only',
    async (status) => {
      behaviours.set('groq', httpError(status))
      await define().run('secret-input')
      expect(vi.mocked(logger.warn).mock.calls).toEqual([
        [
          {
            agent: 'a',
            provider: 'groq',
            model: 'openai/gpt-oss-120b',
            status,
          },
          'AI provider refused the request',
        ],
      ])
    }
  )

  it('stays quiet on a 500', async () => {
    behaviours.set('groq', httpError(500))
    await define().run('y')
    expect(logger.warn).not.toHaveBeenCalled()
  })
})
