import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  calls,
  reply,
} from '@lib/ai/__tests__/support/fake-provider'
import { state, store } from '@lib/ai/__tests__/support/fake-redis'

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
  instructions: 'Write a title.',
  inputSchema: z.object({ topic: z.string() }),
  outputSchema: z.object({ title: z.string() }),
})
const run = () => agent.run({ topic: 'anime' })
const use = (id: string, used: number) =>
  store.set(`ai:quota:${id}:requests:day:2026-12-26`, {
    value: used,
    expiresAt: Date.now() + 1e8,
  })

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-26T10:00:05Z'), toFake: ['Date'] })
  resetWorld()
})
afterEach(() => vi.useRealTimers())

describe('runner', () => {
  it('returns unavailable with no provider configured', async () => {
    for (const key of Object.keys(env)) delete env[key]
    expect(await run()).toMatchObject({
      ok: false,
      error: { reason: 'unavailable' },
    })
    expect(calls).toEqual([])
  })

  it('returns output, provider, model, attempts, usage and latency', async () => {
    const result = await run()
    expect(result).toMatchObject({
      ok: true,
      output: { title: 'ok' },
      provider: 'groq',
      model: 'openai/gpt-oss-120b',
      attempts: 1,
      usage: { inputTokens: 100, outputTokens: 50 },
      latencyMs: expect.any(Number),
    })
    expect(
      store.get('ai:quota:groq/openai/gpt-oss-120b:tokens:day:2026-12-26')
        ?.value
    ).toBe(150)
  })

  it('picks the provider with the largest share of its day left', async () => {
    use('groq/openai/gpt-oss-120b', 90)
    use('openrouter', 10)
    store.set('ai:quota:cloudflare:neurons:day:2026-12-26', {
      value: 9000,
      expiresAt: Date.now() + 1e8,
    })
    expect(await run()).toMatchObject({ provider: 'openrouter' })
  })

  it('is exhausted, with no call, when every day limit is spent', async () => {
    use('groq/openai/gpt-oss-120b', 100)
    use('openrouter', 50)
    delete env.AI_CLOUDFLARE_API_TOKEN
    expect(await run()).toMatchObject({
      ok: false,
      error: { reason: 'exhausted' },
    })
    expect(calls).toEqual([])
  })

  it('does not call when Dragonfly is down', async () => {
    state.isDown = true
    expect(await run()).toMatchObject({
      ok: false,
      error: { reason: 'failed', code: 'quota-store' },
    })
    expect(calls).toEqual([])
  })

  it('rotates past invalid output and counts its tokens', async () => {
    behaviours.set('groq', reply('not json', 70, 30))
    behaviours.set('cloudflare', reply('```json\n{"title":1}\n```'))
    const result = await run()
    expect(result).toMatchObject({
      ok: true,
      provider: 'openrouter',
      attempts: 6,
    })
    expect(
      store.get('ai:quota:groq/openai/gpt-oss-120b:tokens:day:2026-12-26')
        ?.value
    ).toBe(100)
  })

  it('accepts fenced JSON from a prompt provider', async () => {
    delete env.AI_GROQ_API_KEY
    behaviours.set('cloudflare', reply('```json\n{"title":"a"}\n```'))
    expect(await run()).toMatchObject({ output: { title: 'a' } })
  })

  it('fails on invalid input without calling', async () => {
    const result = await agent.run({ topic: 1 as unknown as string })
    expect(result).toMatchObject({
      ok: false,
      error: { reason: 'failed', code: 'invalid-input' },
    })
    expect(calls).toEqual([])
  })

  it('refuses a request larger than a limit without calling', async () => {
    delete env.AI_CLOUDFLARE_API_TOKEN
    delete env.AI_OPENROUTER_API_KEY
    const huge = defineAgent({
      name: 'huge',
      instructions: 'x',
      inputSchema: z.string(),
      outputSchema: z.string(),
      limits: { maxOutputTokens: 9000 },
    })
    expect(await huge.run('y')).toMatchObject({
      error: { reason: 'exhausted' },
    })
    expect(calls).toEqual([])
  })
})
