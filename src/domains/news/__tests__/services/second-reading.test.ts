import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readAgain } from '@news/services/composer/reading'

const check = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@ai/agents/news-checker', () => ({ checkNewsArticle: check }))

const input = {
  facts: [{ id: 'f1', text: 'Announced on 2027-01-01' }],
  catalog: [{ id: 'c1', text: 'An anime' }],
} as never
const draft = {
  title: 'Head',
  standfirst: 'Sum',
  body: [
    { type: 'paragraph', text: 'One.' },
    { type: 'trailer', youtubeId: 'abcdefghijk' },
  ],
  modelName: 'gemini/flash',
} as never

beforeEach(() => {
  check.mockReset().mockResolvedValue({
    ok: true,
    output: { agrees: true, findings: [] },
  })
})

describe('readAgain', () => {
  it('asks another provider with the facts and the article', async () => {
    expect(await readAgain(input, draft)).toEqual({
      status: 'read',
      findings: [],
    })
    expect(check).toHaveBeenCalledWith(
      {
        facts: [
          { id: 'f1', text: 'Announced on 2027-01-01' },
          { id: 'c1', text: 'An anime' },
        ],
        article: { headline: 'Head', standfirst: 'Sum', paragraphs: ['One.'] },
      },
      { writerProvider: 'gemini', writerModel: 'flash' }
    )
  })

  it.each([
    ['no answer', { ok: false }],
    [
      'disagreement without a finding',
      { ok: true, output: { agrees: false, findings: [] } },
    ],
  ])('could not read with %s', async (_, answer) => {
    check.mockResolvedValue(answer)

    expect(await readAgain(input, draft)).toEqual({ status: 'failed' })
  })

  it('keeps the slashes of a model name', async () => {
    const written = { ...(draft as object), modelName: 'requesty/google/g' }
    await readAgain(input, written as never)

    expect(check).toHaveBeenCalledWith(expect.anything(), {
      writerProvider: 'requesty',
      writerModel: 'google/g',
    })
  })

  it('takes a thrown error as not read', async () => {
    check.mockRejectedValue(new Error('down'))

    expect(await readAgain(input, draft)).toEqual({ status: 'failed' })
  })
})
