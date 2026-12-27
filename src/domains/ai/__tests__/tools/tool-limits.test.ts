import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  behaviours,
  calls,
  reply,
  steps,
  toolCalls,
} from '@lib/ai/__tests__/support/fake-provider'
import { store } from '@lib/ai/__tests__/support/fake-redis'
import {
  agent,
  ask,
  lookup,
  run,
  sent,
  service,
  startWorld,
} from './support-agent'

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

describe('limits of an agent with tools', () => {
  it('forces an answer at the step limit, else rotates', async () => {
    behaviours.set('groq', ask)
    behaviours.set('cloudflare', reply('{"title":"b"}'))
    expect(await run()).toMatchObject({ provider: 'cloudflare' })
    expect(calls).toEqual(['groq', 'groq', 'groq', 'cloudflare'])
  })

  it('stops running tools past the call limit', async () => {
    const many = Array.from({ length: 9 }, (): [string, unknown] => [
      'lookup',
      { id: 1 },
    ])
    behaviours.set('groq', steps(toolCalls(...many), reply('{"title":"ok"}')))
    await run()
    expect(service).toHaveBeenCalledTimes(6)
    expect(sent(1)).toContain('too-many-calls')
  })

  it('does not blame the provider for a tool that hangs', async () => {
    vi.useRealTimers()
    service.mockReturnValue(new Promise(() => {}))
    behaviours.set('groq', ask)
    const result = await agent.run(
      { topic: 'x' },
      { tools: [lookup], budgetMs: 10_050, signal: undefined }
    )
    expect(result).toMatchObject({ ok: false })
    expect(calls).toEqual(['groq'])
    expect([...store.keys()].join()).not.toContain('cooldown')
  }, 15_000)

  it.each([[[]], [[lookup, lookup]]])(
    'refuses tools other than the declared ones',
    async (tools) => {
      const result = await agent.run({ topic: 'x' }, { tools })
      expect(result).toMatchObject({ error: { code: 'invalid-input' } })
      expect(calls).toEqual([])
    }
  )

  it('cleans the input it sends', async () => {
    await agent.run({ topic: '<b>ani</b>\u200Bme' }, { tools: [lookup] })
    expect(sent(0)).toContain('anime')
    expect(sent(0)).not.toContain('<b>')
  })
})
