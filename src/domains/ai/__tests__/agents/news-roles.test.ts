/** Who does each job of an article, whose turn it is, and who never may. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authorNewsArticle } from '@ai/agents/news-author'
import { checkNewsArticle } from '@ai/agents/news-checker'
import { familyOf } from '@ai/agents/news-checker/family'
import { editSentences } from '@ai/agents/news-editor'
import { modelsOf, NEWS_MODELS, rotate } from '@ai/agents/news-reader'
import { PROVIDERS } from '@lib/ai/providers/entries'

const run = vi.hoisted(() => vi.fn())
const incr = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@lib/cache/client', () => ({ redis: { incr } }))
vi.mock('@ai/repositories/ai-usage', () => ({ connectAiUsage: vi.fn() }))
vi.mock('@ai/agents/news-writer/lines', async (original) => ({
  ...(await original<object>()),
  runLines: run,
}))

const GPT = 'openai/gpt-oss-120b'
const CF_GPT = '@cf/openai/gpt-oss-120b'
const MISTRAL = '@cf/mistralai/mistral-small-3.1-24b-instruct'
const GEMINI = 'gemini-3.5-flash-lite'
const GLM = 'glm-4.7-flash'
const COHERE = 'command-a-plus-05-2026'
const GEMMA = 'google/gemma-4-31b-it:free'
const QWEN = '@cf/qwen/qwen3-30b-a3b-fp8'
const SLOW_GEMMA = 'google/gemma-4-31b-it'

const input = {
  sources: ['S1 a'],
  catalog: [],
  sentences: ['A b.'],
  asked: [1],
}
const page = {
  number: 1,
  outlet: 'a',
  sourceName: 'A',
  date: '2026-12-25',
  paragraphs: ['Title', 'A lantern wakes in the harbor.'],
}
const read = (
  writerModel: string,
  firstReader?: string,
  editorModels = [GPT]
) =>
  checkNewsArticle(input, {
    writerProvider: 'x',
    writerModel,
    editorModels,
    firstReader,
  })
const last = () => run.mock.lastCall?.[0]
const wanted = (): string[] => last().models.prefer

let turns: Record<string, number> = {}
beforeEach(() => {
  turns = {}
  run.mockReset().mockResolvedValue({ ok: false })
  incr.mockReset().mockImplementation(async (key: string) => {
    turns[key] = (turns[key] ?? -1) + 1
    return turns[key]
  })
})

describe('the order of each job', () => {
  it('starts the author on the other provider each time, reserves last', async () => {
    await authorNewsArticle([page], [])
    expect(wanted()).toEqual([GPT, CF_GPT, MISTRAL, GEMINI])
    await authorNewsArticle([page], [])
    expect(wanted()).toEqual([CF_GPT, GPT, MISTRAL, GEMINI])
  })

  it('turns the editor, and gives a second round to the big one', async () => {
    const problem = [{ sentence: 'A.', reasons: ['b'], facts: [] }]
    await editSentences(problem)
    expect(wanted()).toEqual(['openai/gpt-oss-20b', GPT])
    await editSentences(problem)
    expect(wanted()[0]).toBe(GPT)
    await editSentences(problem, { isRetry: true })
    expect(wanted()[0]).toBe(GPT)
  })

  it('turns both readers over one pool, Requesty only in reserve', async () => {
    const pairs = []
    for (let at = 0; at < 6; at++) {
      await read(GPT)
      const [first] = wanted()
      expect(wanted().at(-1)).toBe(SLOW_GEMMA)
      await read(GPT, first)
      pairs.push([first, wanted()[0]])
    }
    expect(pairs).toEqual([
      [GEMINI, MISTRAL],
      [MISTRAL, GLM],
      [GLM, COHERE],
      [COHERE, GEMMA],
      [GEMMA, QWEN],
      [QWEN, GEMINI],
    ])
  })

  it('gives the slow reserve its whole minute', async () => {
    await read(GPT, MISTRAL)
    const { minTimeMs = 0 } =
      PROVIDERS.find(({ id }) => id === 'requesty')?.models[0] ?? {}
    expect(last().timeoutMs).toBeGreaterThanOrEqual(minTimeMs)
    expect(run.mock.lastCall?.[2].budgetMs).toBe(6 * last().timeoutMs)
  })

  it('starts at the first without Dragonfly', async () => {
    incr.mockRejectedValue(new Error('down'))
    await authorNewsArticle([page], [])
    expect(wanted()[0]).toBe(GPT)
  })

  it.each(Object.entries(NEWS_MODELS))(
    'gives everyone of %s a turn before repeating',
    (_, { equals }) => {
      const firsts = equals.map((__, turn) => rotate(equals, turn)[0])
      expect(new Set(firsts).size).toBe(equals.length)
      expect(rotate(equals, equals.length)).toEqual([...equals])
    }
  )
})

describe('four hands of different families', () => {
  const authors = [GPT, CF_GPT, MISTRAL, GEMINI]

  it.each(authors)('for what %s wrote', async (author) => {
    await read(author)
    const firsts = [...wanted()]
    expect(firsts.length).toBeGreaterThan(0)
    for (const first of firsts) {
      const hands = [author, GPT, first].map(familyOf)
      expect([author, GPT].map(familyOf)).not.toContain(familyOf(first))
      await read(author, first)
      expect(wanted().length).toBeGreaterThan(0)
      for (const second of wanted()) {
        expect(hands).not.toContain(familyOf(second))
      }
    }
  })

  it('counts Gemini and Gemma as one', async () => {
    await read(GPT, GEMINI)
    expect(wanted()).toEqual([MISTRAL, GLM, COHERE, QWEN])
  })

  it.each(authors)(
    'for what %s wrote, with Cloudflare spent',
    async (author) => {
      const isLeft = (id: string) => !id.startsWith('@cf/')
      await read(author)
      const firsts = wanted().filter(isLeft)
      expect(new Set(firsts.map(familyOf)).size).toBeGreaterThanOrEqual(2)
      for (const first of firsts) {
        await read(author, first)
        const seconds = wanted().filter(isLeft)
        expect(seconds.length).toBeGreaterThan(0)
        expect(seconds.map(familyOf)).not.toContain(familyOf(first))
      }
    }
  )

  it('leaves nobody when every family had a hand in it', async () => {
    await read(MISTRAL, undefined, [GEMINI, GLM, COHERE, QWEN])
    expect(wanted()).toEqual([])
    const { exclude } = last().models
    const left = PROVIDERS.filter(({ id }) => !exclude.includes(id))
      .flatMap(({ models }) => models)
      .filter(({ id }) => !exclude.includes(id))
    expect(left).toEqual([])
  })
})

describe('who never sees a page', () => {
  it.each(Object.keys(NEWS_MODELS) as (keyof typeof NEWS_MODELS)[])(
    'as %s',
    (role) => {
      const { prefer, exclude } = modelsOf(role, 0)
      expect(exclude).toEqual(
        expect.arrayContaining(['nvidia', 'kilo', 'ovhcloud'])
      )
      const left = PROVIDERS.filter(({ id }) => !exclude.includes(id))
        .flatMap(({ models }) => models.map(({ id }) => id))
        .filter((id) => !exclude.includes(id))
      expect([...new Set(left)].sort()).toEqual([...prefer].sort())
    }
  )
})

it('stops before image search does', async () => {
  await read(GPT)
  expect(last().maxQuotaShare).toBe(0.4)
  await authorNewsArticle([page], [])
  expect(last().maxQuotaShare).toBeLessThan(0.6)
})
