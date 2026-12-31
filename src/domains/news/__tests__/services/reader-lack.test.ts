import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readAgain } from '@news/services/composer/reading'

const check = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@ai/agents/news-checker', () => ({ checkNewsArticle: check }))

const page = {
  number: 1,
  outlet: 'animecorner',
  sourceName: 'Anime Corner',
  date: '2026-12-25',
  paragraphs: ['One was announced.'],
}
const sources = { pages: [page], readerProvider: 'groq' }
const catalog = [{ text: 'An anime' }]
const draft = {
  title: 'Head',
  standfirst: 'Sum',
  body: [
    { type: 'paragraph', text: 'One. Two.' },
    { type: 'trailer', youtubeId: 'abcdefghijk' },
  ],
  modelName: 'gemini/flash',
} as never
const read = (written = draft) => readAgain(sources, catalog, written)

const said = (number: number, over = {}) => ({
  number,
  places: ['S1P1'],
  missing: '',
  verdict: 'supported',
  ...over,
})
const answered = (...answers: object[]) => ({
  ok: true,
  provider: 'cloudflare',
  output: { answers },
})

beforeEach(() => {
  check.mockReset().mockResolvedValue(answered(said(1)))
})

describe('what a reader says is lacking', () => {
  const answerOf = async (missing: string, text = 'One.') => {
    check.mockResolvedValue(answered(said(1, { missing })))
    const written = { ...(draft as object), title: text } as never
    const seen = await read(written)
    return seen.status === 'read' ? seen.answers.get(text) : null
  }

  it.each(['', 'none', 'None.', '"nothing"', 'N/A', '-', '[]'])(
    'is nothing: %j',
    async (missing) => {
      expect(await answerOf(missing)).toMatchObject({
        verdict: 'supported',
        missing: '',
      })
    }
  )

  it.each([
    ['announced', 'One was announced.'],
    ['none', 'Of the five none was announced.'],
  ])('is a word, and the answer unclear: %s', async (missing, text) => {
    expect(await answerOf(missing, text)).toMatchObject({ verdict: 'unclear' })
  })
})
