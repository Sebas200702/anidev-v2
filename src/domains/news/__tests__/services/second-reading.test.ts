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

beforeEach(() => {
  check.mockReset().mockResolvedValue({
    ok: true,
    provider: 'cloudflare',
    output: { agrees: true, wrong: [] },
  })
})

describe('readAgain', () => {
  it('compares each sentence with the pages, by another provider', async () => {
    expect(await read()).toEqual({ status: 'read', findings: [] })
    expect(check).toHaveBeenCalledWith(
      {
        sources: ['S1 animecorner 2026-12-25', 'P1 One was announced.'],
        catalog: ['An anime'],
        sentences: ['Head', 'Sum', 'One.', 'Two.'],
      },
      {
        readerProvider: 'groq',
        writerProvider: 'gemini',
        writerModel: 'flash',
      }
    )
  })

  it('names the sentences it does not find, even if it agrees', async () => {
    check.mockResolvedValue({ ok: true, output: { agrees: true, wrong: [4] } })
    expect(await read()).toMatchObject({
      status: 'read',
      findings: [{ kind: 'claim', quote: 'Two.' }],
    })
  })

  it.each([
    ['no answer', { ok: false }],
    [
      'a no without numbers',
      { ok: true, output: { agrees: false, wrong: [] } },
    ],
    ['no such sentence', { ok: true, output: { agrees: false, wrong: [9] } }],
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
