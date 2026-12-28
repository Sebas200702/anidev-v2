/** Two readers that both must say yes: any other pair of answers cuts it. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { material, twoOutlets } from '@news/__tests__/utils/story-material'
import { answers } from '@news/__tests__/services/gate-fakes'
import { prepare } from '@news/services/composer/gate'
import type { ReadStory } from '@news/services/composer/sources'
import type { NewsDraft } from '@news/types'
import { buildStoryInput } from '@news/utils/story-input'

const check = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: { NEWS_AUTO_PUBLISH: 'true' } }))
vi.mock('@news/repositories/news-draft', () => ({ newsDraftRepository: {} }))
vi.mock('@ai/agents/news-editor', () => ({
  editSentences: async () => ({ ok: false }),
}))
vi.mock('@ai/agents/news-checker', () => ({ checkNewsArticle: check }))
vi.mock('@news/services/lit-artwork', () => ({
  litArtwork: async (images: unknown) => images,
}))
vi.mock('@news/services/news-artwork', () => ({
  newsArtworkService: { options: async () => [], context: async () => null },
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
const calm = [
  'The story is a quiet journey.',
  'It is a gentle tale.',
  'The pace is slow.',
]
const readOf = (...more: string[]): ReadStory => {
  const built = buildStoryInput(material({ signals: twoOutlets() }))
  const main = { isFound: true, isConfirmed: true, why: '' }
  const paragraphs = [
    lead,
    'The story is a quiet journey and a gentle tale, told at a slow pace.',
    ...more,
  ]
  const page = {
    number: 1,
    outlet: 'animecorner',
    sourceName: 'Anime Corner',
    date: '2026-12-25',
    paragraphs,
  }
  return {
    built: { ...built, main: { ...main, terms: ['January 15, 2027'] } },
    sources: { pages: [page] },
    isSuspicious: false,
  } as never
}
const draftOf = (over: object, ...more: string[]): NewsDraft =>
  ({
    title: lead.slice(0, -1),
    standfirst: lead,
    body: [{ type: 'paragraph', text: [lead, ...calm, ...more].join(' ') }],
    composedBy: 'model',
    modelName: 'groq/openai/gpt-oss-120b',
    checkFlags: [],
    ...over,
  }) as never
const judge = async (read: ReadStory, draft: NewsDraft) => {
  const ready = await prepare(story, read, draft, true)
  const doubts = ready.decide({
    isStillShown: true,
    hasSureMain: true,
    isAdult: false,
    publishedToday: 0,
  })
  const { title, standfirst, body } = ready.draft
  return { doubts, text: JSON.stringify([title, standfirst, body]) }
}

type Answer = { number: number; verdict: string; places: string[] }
type Change = (answer: Answer, isWrong: boolean, isSecond: boolean) => Answer[]
const REJECTED = 'not supported'
/** What happens to the answers; `isWrong` is the one about the false text. */
const MODES: Record<string, Change> = {
  unclear: (a, is) => [is ? { ...a, verdict: 'unclear' } : a],
  unanswered: (a, is) => (is ? [] : [a]),
  'one answer only': (a) => (a.number === 1 ? [a] : []),
  'second unclear': (a, is, two) => [
    is && two ? { ...a, verdict: 'unclear' } : a,
  ],
  'second silent on it': (a, is, two) => (is && two ? [] : [a]),
  'second twice': (a, is, two) =>
    is && two ? [a, { ...a, verdict: REJECTED }] : [a],
  'second shifted': (a, _, two) => [two ? { ...a, number: a.number + 1 } : a],
  'second with a false place': (a, is, two) => [
    is && two ? { ...a, places: ['S9P9'] } : a,
  ],
  'second against': (a, is, two) => [
    is && two ? { ...a, verdict: REJECTED } : a,
  ],
}
const arrange = (wrong: string, change: Change, isSecondDown = false) =>
  check.mockImplementation(async (input, { firstReader }) => {
    const isSecond = !!firstReader
    if (isSecond && isSecondDown) {
      return { ok: false, error: { reason: 'failed', requests: 1 } }
    }
    const result = await answers()(input)
    const at = input.sentences.indexOf(wrong) + 1
    const changed = (result.output.answers as Answer[]).flatMap((answer) =>
      change(answer, answer.number === at, isSecond)
    )
    const model = isSecond ? 'glm-4.7-flash' : 'gemini-3.5-flash-lite'
    return { ...result, model, output: { answers: changed } }
  })

const PAIRS = [
  [
    'Kyoto Animation took over production from Studio Bones.',
    'Studio Bones took over production from Kyoto Animation.',
  ],
  [
    'The anime will premiere after the manga ends.',
    'The anime will premiere before the manga ends.',
  ],
]
const cases = PAIRS.flatMap(([onPage, wrong]) =>
  ['body', 'title', 'standfirst'].flatMap((where) =>
    [...Object.keys(MODES), 'second down'].map(
      (mode) => [mode, where, wrong, onPage] as const
    )
  )
)

beforeEach(() => {
  check.mockReset()
})

describe('a false sentence', () => {
  it.each(cases)('never publishes: %s, %s, "%s"', async (...given) => {
    const [mode, where, wrong, onPage] = given
    arrange(wrong, MODES[mode] ?? ((a) => [a]), mode === 'second down')
    const draft =
      where === 'body' ? draftOf({}, wrong) : draftOf({ [where]: wrong })
    const { doubts, text } = await judge(readOf(onPage), draft)
    expect(check).toHaveBeenCalled()
    expect(doubts.length > 0 || !text.includes(wrong)).toBe(true)
  })
})

describe('grave news of somebody', () => {
  const GRAVE = [
    'The director suffered a stroke and will take a break.',
    'The director was diagnosed with leukemia.',
    'The director underwent surgery after a heart attack.',
    'The director was stabbed in an arson attack.',
    'The director was arrested in Tokyo.',
  ]
  it.each(
    GRAVE.flatMap((text) => [[text, false] as const, [text, true] as const])
  )(
    'ends the story, no reader asked: "%s", backed: %s',
    async (text, isBacked) => {
      const read = readOf(text)
      if (isBacked) read.built.input.facts.push({ id: 'F9', text } as never)
      const { doubts } = await judge(read, draftOf({}, text))
      expect(doubts).toContainEqual({ code: 'type', quote: text })
      expect(check).not.toHaveBeenCalled()
    }
  )

  it('ends it though the sentence went before the gate', async () => {
    const read = readOf(GRAVE[0])
    const body = [{ subheading: null, text: GRAVE[0], places: [] }]
    const written = { headline: lead, standfirst: lead, body }
    Object.assign(read.sources as object, { article: { written, catalog: [] } })
    const { doubts } = await judge(read, draftOf({}))
    expect(doubts).toContainEqual({ code: 'type', quote: GRAVE[0] })
  })
})
