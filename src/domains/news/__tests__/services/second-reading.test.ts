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

describe('readAgain', () => {
  it('asks about each sentence with the whole pages', async () => {
    await read()
    expect(check).toHaveBeenCalledWith(
      {
        sources: ['S1 animecorner 2026-12-25', 'P1 One was announced.'],
        catalog: ['An anime'],
        sentences: ['Head', 'Sum', 'One.', 'Two.'],
        asked: [1, 2, 3, 4],
      },
      {
        writerProvider: 'gemini',
        writerModel: 'flash',
        editorModels: [],
        maxAttempts: undefined,
      }
    )
  })

  it('gives a bare day the year of its page', async () => {
    const paragraphs = ['It began on December 27. More comes on January 8.']
    const dated = { ...sources, pages: [{ ...page, paragraphs }] }
    await readAgain(dated, catalog, draft)
    expect(check.mock.calls[0][0].sources[1]).toBe(
      'P1 It began on December 27, 2026. More comes on January 8, 2027.'
    )
  })

  it('asks about the open ones alone, beside the rest', async () => {
    await readAgain(sources, catalog, draft, ['Two.'])
    const [[asked]] = check.mock.calls
    expect(asked.asked).toEqual([4])
    expect(asked.sentences).toHaveLength(4)
  })

  it('asks nothing without an open sentence', async () => {
    const result = await readAgain(sources, catalog, draft, [])
    expect(result).toEqual({ status: 'skipped' })
    expect(check).not.toHaveBeenCalled()
  })

  const answersTo = async (...answers: object[]) => {
    check.mockResolvedValue(answered(...answers))
    const result = await read()
    return result.status === 'read' ? result.answers : null
  }

  it('keeps the words a sentence lacks, and never those of a page', async () => {
    const found = await answersTo(
      said(4, { verdict: 'not supported', missing: 'two' }),
      said(3, { verdict: 'not supported', missing: 'was announced on air' })
    )
    expect(found?.get('Two.')).toMatchObject({ missing: 'two' })
    expect(found?.get('One.')).toMatchObject({ missing: '' })
  })

  it('takes a supported one that lacks words as unclear', async () => {
    const found = await answersTo(said(4, { missing: 'Two' }))
    expect(found?.get('Two.')?.verdict).toBe('unclear')
  })

  it('takes the worse of two answers for one sentence', async () => {
    const no = said(4, { verdict: 'not supported' })
    for (const both of [
      [no, said(4)],
      [said(4), no],
    ]) {
      const found = await answersTo(...both)
      expect(found?.get('Two.')?.verdict).toBe('not supported')
    }
  })

  it.each([
    ['no answer', { ok: false }],
    ['no sentence', answered()],
    ['no such sentence', answered(said(9))],
  ])('could not read with %s', async (_, answer) => {
    check.mockResolvedValue(answer)
    expect(await read()).toEqual({ status: 'failed' })
  })

  it('keeps the slashes of a model name', async () => {
    await read({
      ...(draft as object),
      modelName: 'requesty/google/g',
    } as never)
    expect(check).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        writerProvider: 'requesty',
        writerModel: 'google/g',
      })
    )
  })

  it('takes a thrown error as not read', async () => {
    check.mockRejectedValue(new Error('down'))
    expect(await read()).toEqual({ status: 'failed' })
  })
})
