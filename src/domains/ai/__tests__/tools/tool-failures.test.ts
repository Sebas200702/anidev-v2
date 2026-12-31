import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { defineTool } from '@ai/tools'
import {
  behaviours,
  calls,
  httpError,
  reply,
  steps,
} from '@lib/ai/__tests__/support/fake-provider'
import { store } from '@lib/ai/__tests__/support/fake-redis'
import { ask, run, sent, startWorld } from './support-agent'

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

const hang = vi.fn(() => new Promise<never>(() => {}))
const slow = defineTool({
  name: 'lookup',
  description: 'Hangs.',
  inputSchema: z.object({ id: z.number() }),
  outputSchema: z.object({}),
  timeoutMs: 20,
  run: hang,
})
const agent = defineAgent({
  name: 'patient',
  instructions: 'Write a title.',
  inputSchema: z.string(),
  outputSchema: z.object({ title: z.string() }),
  tools: ['lookup'],
})
const cooled = () => [...store.keys()].join().includes('cooldown')

beforeEach(() => {
  startWorld()
  hang.mockClear()
})
afterEach(() => vi.useRealTimers())

describe('a tool that times out', () => {
  it('tells the model and lets the run go on', async () => {
    behaviours.set('groq', steps(ask, reply('{"title":"ok"}')))
    const result = await agent.run('x', { tools: [slow] })
    expect(result).toMatchObject({ provider: 'groq', attempts: 1 })
    expect(sent(1)).toContain('timeout')
    expect(cooled()).toBe(false)
  })

  it('is not waited for again by the next provider', async () => {
    behaviours.set('groq', steps(ask, httpError(500)))
    behaviours.set('cloudflare', steps(ask, reply('{"title":"b"}')))
    const result = await agent.run('x', { tools: [slow] })
    expect(result).toMatchObject({ provider: 'cloudflare' })
    expect(hang).toHaveBeenCalledTimes(1)
    expect(sent(3)).toContain('timeout')
  })
})

describe('a 400 on a request with tools', () => {
  it('is invalid output on Groq and never ends the run', async () => {
    behaviours.set('groq', httpError(400))
    behaviours.set('cloudflare', httpError(400))
    behaviours.set('openrouter', reply('{"title":"c"}'))
    expect(await run()).toMatchObject({ provider: 'openrouter', attempts: 5 })
    // Cloudflare has three text models.
    expect(calls).toEqual([
      'groq',
      'cloudflare',
      'cloudflare',
      'cloudflare',
      'openrouter',
    ])
  })

  it('stays a refused request without tools', async () => {
    const plain = defineAgent({
      name: 'plain',
      instructions: 'x',
      inputSchema: z.string(),
      outputSchema: z.object({ title: z.string() }),
    })
    behaviours.set('groq', httpError(400))
    behaviours.set('cloudflare', httpError(400))
    expect(await plain.run('x')).toMatchObject({
      error: { code: 'bad-request' },
    })
  })
})
