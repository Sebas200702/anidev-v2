import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { identifyAnime, matchAnimeEntry } from '@ai/agents'
import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  modelCalls,
  prompts,
  reply,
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

const image = { bytes: new Uint8Array([1]), mediaType: 'image/jpeg' }
const entry = (label: string, withImage: boolean) => ({
  label,
  malId: 5,
  title: 'Show',
  titleEnglish: null,
  type: 'TV',
  year: 2017,
  season: 'fall',
  episodes: 12,
  characters: ['Asta'],
  image: withImage ? image : null,
})
type Message = { role: string; content: unknown }
const sent = () => prompts[0] as Message[]
const userTexts = () =>
  ((sent()[1]?.content ?? []) as { type: string; text?: string }[]).map(
    (part) => part.text ?? `<${part.type}>`
  )

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-26T10:00:05Z'), toFake: ['Date'] })
  resetWorld()
  env.AI_GEMINI_API_KEY = 'g'
  env.AI_NVIDIA_API_KEY = 'n'
  const answer = reply('{"confidence":0.9}')
  behaviours.set('groq', answer).set('gemini', answer)
})
afterEach(() => vi.useRealTimers())

describe('identification agent', () => {
  it('sends the system prompt, the request and the image', async () => {
    const result = await identifyAnime(image)
    expect(result).toMatchObject({
      ok: true,
      output: { confidence: 0.9, title_romaji: null, characters: [] },
    })
    expect(String(sent()[0]?.content)).toMatch(
      /^You are an expert anime visual identifier\./
    )
    expect(userTexts()).toEqual([
      '"Identify which anime this image is from."',
      '<file>',
    ])
  })

  it('never goes to NVIDIA', async () => {
    for (const id of ['groq', 'openrouter', 'gemini']) {
      behaviours.set(id, reply('not json'))
    }
    await identifyAnime(image)
    expect(modelCalls.some((call) => call.startsWith('nvidia'))).toBe(false)
    expect(modelCalls).toHaveLength(3)
  })
})

describe('order and time of the image agents', () => {
  const hangs = (ms: number) => async () => {
    vi.setSystemTime(Date.now() + ms)
    throw new DOMException('timed out', 'TimeoutError')
  }
  const [groq, gemini] = [
    'groq/qwen/qwen3.8-27b',
    'gemini/gemini-3.5-flash-lite',
  ]

  it('asks Gemini, then Groq, before any other', async () => {
    behaviours.set('groq', reply('{')).set('gemini', reply('{'))
    await identifyAnime(image)
    expect(modelCalls.slice(0, 2)).toEqual([gemini, groq])
    expect(modelCalls).toHaveLength(3)
  })

  it('still has time for Groq after Gemini takes its 3.5 s', async () => {
    behaviours.set('gemini', hangs(3500)).set('groq', reply('{}'))
    const run = await identifyAnime(image, { budgetMs: 5000 })
    expect(run).toMatchObject({ ok: true, attempts: 2 })
  })

  it('starts nothing once the 5 s are gone', async () => {
    behaviours.set('gemini', hangs(3500)).set('groq', hangs(1500))
    const result = await identifyAnime(image, { budgetMs: 5000 })
    expect(result).toMatchObject({ error: { code: 'no-time', attempts: 2 } })
    expect(modelCalls).toEqual([gemini, groq])
  })
})

describe('entry match agent', () => {
  it('sends each candidate as a metadata line, a label and its image', async () => {
    behaviours.set('gemini', reply('{"mal_id":5,"confidence":1,"reason":"r"}'))
    const result = await matchAnimeEntry(image, [
      entry('A', true),
      entry('B', false),
    ])
    expect(result).toMatchObject({ ok: true, output: { mal_id: 5 } })
    const line = (label: string) =>
      `Entry ${label}: mal_id 5 | title "Show" | english "-" | type TV | aired 2017 fall | episodes 12 | main characters Asta`
    expect(userTexts()).toEqual([
      '"Query image:"',
      '<file>',
      line('A'),
      'Image A:',
      '<file>',
      line('B'),
      'Image B: not available',
      'Which entry does the query image belong to? Answer in JSON.',
    ])
  })
})

describe('quota share of the image agents', () => {
  const key = 'ai:quota:groq/qwen/qwen3.8-27b:requests:day:2026-12-26'

  it.each([
    ['identification', () => identifyAnime(image)],
    ['entry match', () => matchAnimeEntry(image, [entry('A', true)])],
  ])('stops %s at 60% of a daily limit', async (_name, run) => {
    for (const id of ['CLOUDFLARE_API_TOKEN', 'OPENROUTER_API_KEY']) {
      delete env[`AI_${id}`]
    }
    delete env.AI_GEMINI_API_KEY
    store.set(key, { value: 60, expiresAt: Date.now() + 60_000 })
    expect(await run()).toMatchObject({ error: { reason: 'exhausted' } })
    expect(modelCalls).toEqual([])
  })
})
