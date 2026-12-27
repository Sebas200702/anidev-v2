/**
 * Providers registered from data only: no selection, quota or runner code
 * knows them.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  httpError,
  modelCalls,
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
vi.mock('@lib/ai/providers/entries', () => {
  const entry = (id: string, terms: string, models: object[]) => ({
    id,
    baseUrl: 'https://fake.test/v1',
    keyEnv: 'FAKE_KEY',
    terms,
    trainsOnInputs: false,
    source: 'https://fake.test/limits',
    limits: [{ unit: 'requests', window: 'month', max: 100 }],
    models,
  })
  const model = (id: string, modality = 'text') => ({
    id,
    modality,
    structuredOutput: 'prompt',
    limits: [{ unit: 'requests', window: 'day', max: 10 }],
  })
  return {
    PROVIDERS: [
      entry('fake', 'production', [
        model('one'),
        model('two'),
        model('painter', 'image'),
      ]),
      entry('trial', 'evaluation', [model('three')]),
      { ...entry('open', 'unclear', [model('four')]), keyEnv: undefined },
    ],
  }
})

const define = (models?: { prefer?: string[]; exclude?: string[] }) =>
  defineAgent({
    name: 'a',
    instructions: 'x',
    inputSchema: z.string(),
    outputSchema: z.object({ title: z.string() }),
    models,
  })
const spend = (model: string, value: number) =>
  store.set(`ai:quota:fake/${model}:requests:day:2026-12-26`, {
    value,
    expiresAt: Date.now() + 1e8,
  })

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-26T10:00:05Z'), toFake: ['Date'] })
  resetWorld()
  env.FAKE_KEY = 'k'
})
afterEach(() => vi.useRealTimers())

describe('provider registry', () => {
  it('serves a data-only provider by largest share', async () => {
    spend('one', 5)
    expect(await define().run('y')).toMatchObject({
      ok: true,
      provider: 'fake',
      model: 'two',
    })
  })

  it('uses every keyed provider unless it is denied', async () => {
    expect(await define({ exclude: ['fake'] }).run('y')).toMatchObject({
      provider: 'trial',
    })
    env.AI_PROVIDER_DENYLIST = ' trial, other'
    expect(await define({ exclude: ['fake'] }).run('y')).toMatchObject({
      error: { reason: 'unavailable' },
    })
  })

  it('keeps a keyless provider off until a flag names it', async () => {
    const only = { exclude: ['fake', 'trial'] }
    expect(await define(only).run('y')).toMatchObject({ ok: false })
    env.AI_KEYLESS_PROVIDERS = 'open'
    expect(await define(only).run('y')).toMatchObject({ provider: 'open' })
  })

  it('applies the agent preference and exclusion', async () => {
    spend('two', 5)
    expect(await define({ prefer: ['two'] }).run('y')).toMatchObject({
      model: 'two',
    })
    expect(await define({ exclude: ['one', 'trial'] }).run('y')).toMatchObject({
      model: 'two',
    })
    expect(await define({ exclude: ['fake', 'trial'] }).run('y')).toMatchObject(
      {
        error: { reason: 'unavailable' },
      }
    )
  })

  it('cools one model on 429 and the whole provider on 401', async () => {
    behaviours.set('fake/one', httpError(429))
    expect(await define().run('y')).toMatchObject({ model: 'two' })
    store.clear()
    modelCalls.length = 0
    behaviours.set('fake/one', httpError(401))
    // Model `two` shares the rejected key, so the next provider serves.
    expect(await define().run('y')).toMatchObject({ provider: 'trial' })
    expect(modelCalls).toEqual(['fake/one', 'trial/three'])
  })

  it('is unavailable for a modality without executor', async () => {
    const painter = defineAgent({
      name: 'p',
      instructions: 'x',
      inputSchema: z.string(),
      outputSchema: z.string(),
      modality: 'image',
    })
    expect(await painter.run('y')).toMatchObject({
      error: { reason: 'unavailable' },
    })
    expect(modelCalls).toEqual([])
  })
})
