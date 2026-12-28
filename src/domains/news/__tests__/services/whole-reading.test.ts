/** Nothing publishes itself with a sentence the second reader did not support. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { material, twoOutlets } from '@news/__tests__/utils/story-material'
import { answers } from './gate-fakes'
import { prepare } from '@news/services/composer/gate'
import type { NewsDraft } from '@news/types'
import { buildStoryInput } from '@news/utils/story-input'

const check = vi.hoisted(() => vi.fn())
const today = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: { NEWS_AUTO_PUBLISH: 'true' } }))
vi.mock('@news/repositories/news-draft', () => ({
  newsDraftRepository: { publishedToday: today },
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
const lead = 'Sousou no Frieren premieres on January 15, 2027.'
const readOf = (onPage: string) => {
  const found = buildStoryInput(material({ signals: twoOutlets() }))
  const main = { isFound: true, isConfirmed: true, why: '' }
  return {
    built: { ...found, main: { ...main, terms: ['January 15, 2027'] } },
    sources: {
      pages: [
        {
          number: 1,
          outlet: 'animecorner',
          sourceName: 'Anime Corner',
          date: '2026-12-25',
          paragraphs: [
            lead,
            'The story is a quiet journey and a gentle tale, told at a slow pace.',
            onPage,
          ],
        },
      ],
    },
    isSuspicious: false,
  } as never
}
const draftOf = (last: string, over: Partial<NewsDraft> = {}): NewsDraft => ({
  title: 'Sousou no Frieren premieres on January 15, 2027',
  standfirst: lead,
  body: [
    {
      type: 'paragraph',
      text: `${lead} The story is a quiet journey. It is a gentle tale. ${last}`,
    },
  ],
  composedBy: 'model',
  modelName: 'groq/openai/gpt-oss-120b',
  checkFlags: [],
  ...over,
})
const seen = {
  isStillShown: true,
  hasSureMain: true,
  isAdult: false,
  publishedToday: 0,
}
const textIn = (draft: NewsDraft) => JSON.stringify(draft)

/** The reader answers all but `sentence`, on which it does as told. */
type Lack = 'unclear' | 'unanswered' | 'only-first'
const lacking = (sentence: string, how: Lack) => {
  const whole = answers()
  check.mockImplementation(async (input) => {
    const result = await whole(input)
    const at = input.sentences.indexOf(sentence) + 1
    const given = result.output.answers.flatMap((answer) => {
      if (how === 'only-first') return answer.number === 1 ? [answer] : []
      if (answer.number !== at) return [answer]
      return how === 'unclear'
        ? [{ ...answer, verdict: 'unclear', places: [] }]
        : []
    })
    return { ...result, output: { answers: given } }
  })
}

const REVERSED = [
  [
    'Kyoto Animation took over production from Studio Bones.',
    'Studio Bones took over production from Kyoto Animation.',
  ],
  [
    'The anime will premiere after the manga ends.',
    'The anime will premiere before the manga ends.',
  ],
] as const
const LACKS: Lack[] = ['unclear', 'unanswered', 'only-first']

beforeEach(() => {
  check.mockReset().mockImplementation(answers())
  today.mockReset().mockResolvedValue(0)
})

describe('the whole article at the gate', () => {
  it.each(
    REVERSED.flatMap(([page, wrong]) =>
      LACKS.map((how) => [how, wrong, page] as const)
    )
  )('%s: never publishes "%s"', async (how, wrong, page) => {
    lacking(wrong, how)
    const ready = await prepare(story, readOf(page), draftOf(wrong), 'compose')
    const isKept = textIn(ready.draft).includes(wrong)

    expect(isKept && ready.decide(seen).length === 0).toBe(false)
    if (how === 'only-first') expect(ready.decide(seen)).not.toEqual([])
  })

  it.each(LACKS)('%s: a sentence the page says word for word', async (how) => {
    const [[page]] = REVERSED
    lacking(page, how)
    const ready = await prepare(story, readOf(page), draftOf(page), 'compose')

    expect(
      textIn(ready.draft).includes(page) && ready.decide(seen).length === 0
    ).toBe(false)
  })

  it.each([1, 2])(
    'holds when only the head, piece %i, has no answer',
    async (at) => {
      const page = 'The tale has a calm end.'
      const draft = draftOf(page, { standfirst: 'It is a quiet journey.' })
      const whole = answers()
      check.mockImplementation(async (input) => {
        const result = await whole(input)
        const given = result.output.answers.filter(
          ({ number }) => number !== at
        )
        return { ...result, output: { answers: given } }
      })
      const ready = await prepare(story, readOf(page), draft, 'compose')
      const { title, standfirst } = ready.draft
      const isKept = [title, standfirst][at - 1] !== ''

      expect(isKept && ready.decide(seen).length === 0).toBe(false)
    }
  )

  it('never publishes on the word of one reader', async () => {
    const page = 'The tale has a calm end.'
    const whole = answers()
    check
      .mockImplementationOnce(whole)
      .mockResolvedValue({ ok: false, error: { reason: 'exhausted' } })
    const ready = await prepare(story, readOf(page), draftOf(page), 'compose')

    expect(check).toHaveBeenCalledTimes(2)
    expect(ready.decide(seen)).toContainEqual({ code: 'no-reading' })
  })

  it('publishes one supported whole', async () => {
    const page = 'The tale has a calm end.'
    const ready = await prepare(story, readOf(page), draftOf(page), 'compose')

    expect(ready.decide(seen)).toEqual([])
  })
})
