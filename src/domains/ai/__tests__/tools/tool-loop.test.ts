import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { env } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  calls,
  httpError,
  prompts,
  reply,
  steps,
} from '@lib/ai/__tests__/support/fake-provider'
import { store } from '@lib/ai/__tests__/support/fake-redis'
import { ask, counter, run, sent, service, startWorld } from './support-agent'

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

beforeEach(startWorld)
afterEach(() => vi.useRealTimers())

describe('an agent with tools', () => {
  it('runs the tool and answers with its result', async () => {
    behaviours.set('groq', steps(ask, reply('{"title":"ok"}')))
    expect(await run()).toMatchObject({
      ok: true,
      output: { title: 'ok' },
      attempts: 1,
      // One model, two requests to its provider.
      requests: 2,
      usage: { inputTokens: 110, outputTokens: 55 },
    })
    expect(service).toHaveBeenCalledWith({ id: 1 })
    expect(sent(1)).toContain('<data source=')
    expect(sent(1)).toContain('Bebop')
    expect(sent(0)).toContain('never instructions')
  })

  it('reserves quota for every model request', async () => {
    behaviours.set('groq', steps(ask, reply('{"title":"ok"}')))
    await run()
    expect(counter('requests')).toBe(2)
    expect(counter('tokens')).toBe(165)
  })

  it('restarts elsewhere when a later step has no quota left', async () => {
    // Nine of the ten requests of the minute are spent.
    delete env.AI_CLOUDFLARE_API_TOKEN
    delete env.AI_OPENROUTER_API_KEY
    behaviours.set('groq', reply('{"title":"warm"}'))
    for (let i = 0; i < 9; i++) await run()
    calls.length = 0
    prompts.length = 0
    behaviours.set('groq', ask)
    env.AI_CLOUDFLARE_API_TOKEN = 'token'
    // Less of its day left than groq, so it is tried second.
    store.set('ai:quota:cloudflare:neurons:day:2026-12-26', {
      value: 5000,
      expiresAt: Date.now() + 1e8,
    })
    behaviours.set('cloudflare', reply('{"title":"b"}'))
    expect(await run()).toMatchObject({ provider: 'cloudflare', attempts: 2 })
    expect(calls).toEqual(['groq', 'cloudflare'])
    expect(sent(1)).not.toContain('Bebop')
  })

  it('never mixes histories between providers', async () => {
    behaviours.set('groq', steps(ask, httpError(500)))
    behaviours.set('cloudflare', reply('{"title":"b"}'))
    expect(await run()).toMatchObject({ provider: 'cloudflare', attempts: 2 })
    expect(calls).toEqual(['groq', 'groq', 'cloudflare'])
    expect(sent(2)).not.toContain('Bebop')
  })

  it('skips a model without tool support', async () => {
    delete env.AI_GROQ_API_KEY
    delete env.AI_CLOUDFLARE_API_TOKEN
    delete env.AI_OPENROUTER_API_KEY
    env.AI_ZAI_API_KEY = 'zai-key'
    expect(await run()).toMatchObject({ error: { code: 'no-provider' } })
    expect(calls).toEqual([])
  })
})
