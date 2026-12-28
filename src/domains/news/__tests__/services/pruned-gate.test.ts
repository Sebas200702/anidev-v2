/** The gate judges, and the second reader sees, the pruned draft. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { material, twoOutlets } from '@news/__tests__/utils/story-material'
import { answers } from './gate-fakes'
import { prepare } from '@news/services/composer/gate'
import type { NewsDraft } from '@news/types'
import { buildStoryInput } from '@news/utils/story-input'

const check = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: { NEWS_AUTO_PUBLISH: 'true' } }))
vi.mock('@news/repositories/news-draft', () => ({
  newsDraftRepository: { publishedToday: async () => 0 },
}))
vi.mock('@ai/agents/news-editor', () => ({
  editSentences: async () => ({ ok: false }),
}))
vi.mock('@ai/agents/news-checker', () => ({ checkNewsArticle: check }))
vi.mock('@news/services/lit-artwork', () => ({
  litArtwork: async (images: unknown) => images,
}))
vi.mock('@news/services/news-artwork', () => ({
  newsArtworkService: {
    options: async () => [{ id: 8, type: 'banner', url: '/b' }],
    context: async () => null,
  },
}))

const story = {
  id: 7,
  type: 'announcement',
  shown: 'f',
  facts: 'f',
  signals: material().signals,
  links: [{ type: 'anime', id: 10, confidence: 1, isMain: true }],
  article: null,
} as never
const found = buildStoryInput(material({ signals: twoOutlets() }))
const main = { isFound: true, isConfirmed: true, why: '' }
const read = {
  built: { ...found, main: { ...main, terms: ['January 15, 2027'] } },
  sources: {
    pages: [
      {
        number: 1,
        outlet: 'animecorner',
        sourceName: 'Anime Corner',
        date: '2026-12-25',
        paragraphs: [
          'Sousou no Frieren premieres on January 15, 2027.',
          'The story is a quiet journey and a gentle tale, told at a slow pace.',
        ],
      },
    ],
  },
  isSuspicious: false,
} as never
const lead = 'Sousou no Frieren premieres on January 15, 2027.'
const calm = [
  'The story follows a quiet journey.',
  'It is a gentle tale.',
  'The pace is slow.',
]
const written = (...sentences: string[]): NewsDraft => ({
  title: 'Sousou no Frieren premieres on January 15, 2027',
  standfirst: lead,
  body: [{ type: 'paragraph', text: [lead, ...sentences].join(' ') }],
  composedBy: 'model',
  modelName: 'gemini/flash',
  checkFlags: [],
})
const seen = {
  isStillShown: true,
  hasSureMain: true,
  isAdult: false,
  publishedToday: 0,
}
const judge = async (draft: NewsDraft) => {
  const ready = await prepare(story, read, draft, true)
  return { body: ready.draft.body[0], doubts: ready.decide(seen) }
}
beforeEach(() => {
  check.mockReset().mockImplementation(answers())
})

describe('the pruned draft at the gate', () => {
  it('publishes without the doubtful sentence, whatever its reader says', async () => {
    const { body, doubts } = await judge(written(...calm, 'Foo was cancelled.'))

    expect(body).toMatchObject({ text: [lead, ...calm].join(' ') })
    expect(doubts).toEqual([])
    expect(check).toHaveBeenCalledTimes(2)
  })

  it('removes what the second reader rejects, with no third reading', async () => {
    // A1 is the headline, A2 the summary and the lead, once.
    check.mockImplementation(answers(5))
    const { body, doubts } = await judge(written(...calm))

    expect(body).toMatchObject({
      text: [lead, ...calm.slice(0, 2)].join(' '),
    })
    expect(doubts).toEqual([])
    expect(check).toHaveBeenCalledTimes(2)
  })

  it('keeps it whole when too much would fall', async () => {
    const bad = ['Foo was cancelled.', 'A sequel is in the works.']
    const { body, doubts } = await judge(written(...bad))

    expect(body).toMatchObject({ text: [lead, ...bad].join(' ') })
    expect(doubts.map(({ code }) => code)).toEqual([
      'unsupported',
      'unsupported',
    ])
  })

  it('holds a headline the second reader rejects, with no other', async () => {
    check.mockImplementation(answers(1))
    const draft = written(...calm)
    const { body, doubts } = await judge(draft)

    expect(body).toMatchObject({ text: [lead, ...calm].join(' ') })
    expect(doubts).toContainEqual(
      expect.objectContaining({ code: 'reading', quote: draft.title })
    )
  })

  it('ends a story with a grave sentence both readers support', async () => {
    const grave = 'Sousou no Frieren lost its director, who died.'
    const { body, doubts } = await judge(written(...calm, grave))

    expect(body).toMatchObject({ text: [lead, ...calm, grave].join(' ') })
    expect(doubts).toContainEqual({ code: 'type', quote: grave })
    expect(check).not.toHaveBeenCalled()
  })
})
