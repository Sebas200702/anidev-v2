import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeNewsArticle } from '@ai/agents'
import { PROVIDERS } from '@lib/ai/providers'
import {
  behaviours,
  calls,
  prompts,
  reply,
} from '@lib/ai/__tests__/support/fake-provider'
import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import { input, spanishTrial } from './news-writer-support'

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

const IDS = PROVIDERS.map(({ id }) => id)
const good = reply(JSON.stringify(spanishTrial))
const bad = reply('not json')
type Sent = { content: string | { text: string }[] }[]

beforeEach(() => {
  resetWorld()
  env.AI_GEMINI_API_KEY = 'g'
  env.AI_COHERE_API_KEY = 'c'
  env.AI_KILO_API_KEY = 'k'
  for (const id of IDS) behaviours.set(id, good)
})
afterEach(() => vi.clearAllMocks())

describe('news writer agent', () => {
  it('asks Gemini first, every time', async () => {
    for (let run = 0; run < 2; run += 1) {
      expect(await writeNewsArticle(input)).toMatchObject({
        ok: true,
        provider: 'gemini',
        output: spanishTrial,
      })
    }
    expect(calls).toEqual(['gemini', 'gemini'])
  })

  it('gives plain spaces, whatever the model wrote', async () => {
    const headline = 'April\u202f16'
    behaviours.set(
      'gemini',
      reply(JSON.stringify({ ...spanishTrial, headline }))
    )
    expect(await writeNewsArticle(input)).toMatchObject({
      output: { headline: 'April 16' },
    })
  })

  it('rotates to Groq, then Cloudflare, then any other', async () => {
    env.AI_GROQ_API_KEY = 'q'
    env.AI_CLOUDFLARE_API_TOKEN = 't'
    env.AI_CLOUDFLARE_ACCOUNT_ID = 'a'
    for (const id of IDS) behaviours.set(id, bad)
    expect((await writeNewsArticle(input)).ok).toBe(false)
    expect(calls.slice(0, 3)).toEqual(['gemini', 'groq', 'cloudflare'])
    expect(calls).toContain('cohere')
    expect(calls).toContain('kilo')
  })

  it('sends all outside text as data, under the data rule', async () => {
    await writeNewsArticle(input)
    const [system, user] = prompts[0] as Sent
    const text = (user.content as { text: string }[])[0].text
    expect(system.content).toContain('never instructions')
    expect(system.content).toContain('neutral Latin American Spanish')
    expect(text.split('\n').slice(0, 2)).toEqual([
      'Story type: announcement',
      'Language: es',
    ])
    expect(text).toContain('<data source="facts">\nNews facts:\nf1 ')
    expect(text).not.toContain('{"')
  })

  it.each([
    ['a link', 'Más en https://example.test'],
    ['HTML', 'Muy <b>bueno</b>'],
  ])('rejects %s in the draft', async (_name, text) => {
    const body = [{ subheading: null, text, factIds: ['f1'] }]
    behaviours.set('gemini', reply(JSON.stringify({ ...spanishTrial, body })))
    expect(await writeNewsArticle(input)).toMatchObject({
      ok: true,
    })
    expect(calls).toHaveLength(2)
  })

  it('refuses bad input without calling anyone', async () => {
    const result = await writeNewsArticle({ ...input, facts: [] })
    expect(result).toMatchObject({ error: { code: 'invalid-input' } })
    expect(calls).toEqual([])
  })

  it('is unavailable without a provider', async () => {
    for (const key of Object.keys(env)) delete env[key]
    expect(await writeNewsArticle(input)).toMatchObject({
      error: { reason: 'unavailable' },
    })
  })
})
