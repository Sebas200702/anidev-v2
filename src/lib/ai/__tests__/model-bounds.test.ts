/**
 * Models that must not be chosen: a prompt too long for them or an attempt too
 * short, and the order of preferred ones.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { executorFor } from '@lib/ai/executors'
import { runJob } from '@lib/ai/runner'
import { behaviours, modelCalls, reply } from './support/fake-provider'
import { store } from './support/fake-redis'
import { env, resetWorld } from './support/harness'

vi.mock('@config/env', async () => ({
  env: (await import('./support/harness')).env,
}))
vi.mock('@lib/cache/client', async () => ({
  redis: (await import('./support/fake-redis')).redis,
}))
vi.mock('@lib/ai/providers/model', async () => ({
  createModel: (await import('./support/fake-provider')).createModel,
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const run = (prompt: string, extra: object = {}) =>
  runJob(
    {
      agent: 'a',
      modality: 'text',
      input: {
        instructions: 'Title it.',
        prompt,
        schema: z.object({ title: z.string() }),
        maxOutputTokens: 10,
      },
      ...extra,
    },
    executorFor<{ title: string }>('text')
  )

const only = (...ids: string[]) => {
  for (const key of Object.keys(env)) delete env[key]
  const keys: Record<string, [string, string][]> = {
    requesty: [['AI_REQUESTY_API_KEY', 'k']],
    cloudflare: [
      ['AI_CLOUDFLARE_ACCOUNT_ID', 'a'],
      ['AI_CLOUDFLARE_API_TOKEN', 't'],
    ],
    ovhcloud: [['AI_KEYLESS_PROVIDERS', 'ovhcloud']],
    groq: [['AI_GROQ_API_KEY', 'k']],
    gemini: [['AI_GEMINI_API_KEY', 'k']],
  }
  for (const id of ids) Object.assign(env, Object.fromEntries(keys[id]))
}

beforeEach(resetWorld)

describe('prompt cap', () => {
  it('serves a short prompt on OVHcloud', async () => {
    only('ovhcloud')
    expect(await run('"x"')).toMatchObject({ ok: true })
    expect(modelCalls).toEqual(['ovhcloud/Qwen3.8-27B'])
  })

  it('skips it for more than 1,000 characters, spending nothing', async () => {
    only('ovhcloud')
    expect(await run('x'.repeat(1000))).toMatchObject({
      error: { reason: 'unavailable' },
    })
    expect(modelCalls).toEqual([])
    expect(store.size).toBe(0)
  })
})

describe('slow models', () => {
  it.each([['requesty', 30_000]])(
    'skips %s when the attempt has %i ms',
    async (id, timeoutMs) => {
      only(id)
      expect(await run('"x"', { timeoutMs })).toMatchObject({ ok: false })
      expect(modelCalls).toEqual([])
      expect(store.size).toBe(0)
    }
  )

  it('takes Mistral where 8000 ms are too short for Gemma', async () => {
    only('cloudflare')
    expect(await run('"x"', { timeoutMs: 8_000 })).toMatchObject({ ok: true })
    expect(modelCalls).toEqual([
      'cloudflare/@cf/mistralai/mistral-small-3.1-24b-instruct',
    ])
  })

  it('skips it when the budget left is too short', async () => {
    only('requesty')
    const options = { timeoutMs: 90_000, budgetMs: 30_000 }
    expect(await run('"x"', options)).toMatchObject({ ok: false })
    expect(modelCalls).toEqual([])
  })

  it.each([
    ['requesty', 90_000],
    ['cloudflare', 30_000],
  ])('uses %s with %i ms', async (id, timeoutMs) => {
    only(id)
    expect(await run('"x"', { timeoutMs })).toMatchObject({ ok: true })
  })
})

describe('preference order', () => {
  it('tries preferred models in the order they are listed', async () => {
    only('groq', 'gemini')
    behaviours.set('gemini', reply('not json'))
    await run('"x"', { preference: { prefer: ['gemini', 'groq'] } })
    expect(modelCalls[0]).toBe('gemini/gemini-3.5-flash-lite')
    modelCalls.length = 0
    store.clear()
    await run('"x"', { preference: { prefer: ['groq', 'gemini'] } })
    expect(modelCalls[0]).toBe('groq/openai/gpt-oss-120b')
  })
})
