/** Fakes around the gate: everything is in order until a spec changes it. */
import { answers } from './reader-fake'
import { vi } from 'vitest'
import type { QuotedClaim } from '@ai/agents'
import { answer, story } from '@news/__tests__/services/composer-support'
import {
  material,
  signal,
  twoOutlets,
} from '@news/__tests__/utils/story-material'
import { forget } from './page-reading-fake'
import type { Evidence } from '@news/repositories/news-draft'
import type { Doubt } from '@news/utils/news-doubts'

export const env = { NEWS_AUTO_PUBLISH: 'true' as string | undefined }
export const repo = {
  readStory: vi.fn(),
  insertDraft: vi.fn(),
  replaceDraft: vi.fn(),
  publishedToday: vi.fn(),
}
export const images = vi.fn()
/** The catalog lists of its entry. */
export const context = vi.fn()
export const reading = vi.fn()
export const changed = vi.fn()
export const write = vi.fn()
/** The pages of the story, and what the first reader says of them. */
export const readSourcePages = vi.fn()
export const edit = vi.fn()
export const authorNewsArticle = vi.fn()
export const hasArticlePage = () => true
export const OUTLET_HOSTS: string[] = []
export const page = {
  number: 1,
  outlet: 'animecorner',
  sourceName: 'Anime Corner',
  date: '2026-12-25',
  paragraphs: [
    'Frieren Anime Premieres on January 15',
    'Sousou no Frieren will premiere on January 15, 2027. Its director is Keiichiro Saito.',
  ],
}
export { answers }
const told = 'Sousou no Frieren premieres on January 15, 2027'
/** It tells the news in other words than the headline and the body. */
export const summed =
  'The start of Sousou no Frieren is on January 15, 2027, with Keiichiro Saito as director.'
/** Every sentence names what the page gives. */
export const supported = {
  ...answer,
  output: {
    headline: told,
    standfirst: summed,
    body: [{ subheading: null, text: `${told}.`, factIds: ['f1'] }],
  },
}
/** The answer of the one request: claims, and the article with its places. */
export const authored = (
  claims: QuotedClaim[],
  { headline, standfirst, body } = supported.output,
  places = ['S1P2']
) => ({
  ok: true as const,
  provider: 'groq',
  model: 'openai/gpt-oss-120b',
  requests: 1,
  usage: {},
  output: {
    main: claims[0],
    claims,
    article: {
      headline,
      standfirst,
      body: body.map(({ factIds: _, ...part }) => ({
        ...part,
        places,
      })),
    },
  },
})
export const claim: QuotedClaim = {
  novelty: 'new',
  kind: 'premiere',
  value: '2027-01-15',
  extras: { about: 'Sousou no Frieren' },
  source: 1,
  paragraph: 2,
  quote: 'will premiere on January 15, 2027',
}
/** A second fact: a single one is a brief, which no model writes. */
export const director: QuotedClaim = {
  novelty: 'new',
  kind: 'staff',
  value: 'Keiichiro Saito',
  extras: { role: 'Director' },
  source: 1,
  paragraph: 2,
  quote: 'Its director is Keiichiro Saito',
}
/**
 * `isAlone`: one outlet. `facts`: in place of the usual ones. `decided`: what
 * the transaction would decide.
 */
export const state = {
  isAlone: false,
  facts: null as object | null,
  /** In place of every signal. */
  signals: null as Parameters<typeof signal>[0][] | null,
  /** In place of the catalog entry of the story. */
  entries: null as object[] | null,
  decided: [] as Doubt[],
}

const signalsNow = () => {
  if (state.signals) return state.signals.map(signal)
  if (state.facts) return [signal({ facts: state.facts })]
  return state.isAlone ? [signal()] : twoOutlets()
}

export const loadMaterial = async () =>
  material({
    signals: signalsNow(),
    ...(state.entries && { entries: state.entries as never }),
  })

export const sure = { type: 'anime', id: 10, confidence: 1, isMain: true }
export const evidence: Evidence = {
  isStillShown: true,
  hasSureMain: true,
  isAdult: false,
  publishedToday: 0,
}
export const store = async (
  decide: (seen: Evidence) => Doubt[],
  seen = evidence
) => {
  state.decided = decide(seen)
  return { id: 3, slug: 'a', isPublished: state.decided.length === 0 }
}

export const reset = () => {
  forget()
  vi.clearAllMocks()
  env.NEWS_AUTO_PUBLISH = 'true'
  state.isAlone = false
  state.facts = null
  state.signals = null
  state.entries = null
  repo.readStory.mockResolvedValue({
    ...story(),
    type: 'announcement',
    shown: 'f',
    links: [sure],
  })
  repo.insertDraft.mockImplementation((_, __, decide) => store(decide))
  repo.replaceDraft.mockImplementation((...args) => store(args[4]))
  write.mockResolvedValue(supported)
  readSourcePages.mockResolvedValue({ pages: [page], isSuspicious: false })
  authorNewsArticle.mockResolvedValue(authored([claim, director]))
  repo.publishedToday.mockResolvedValue(0)
  context.mockResolvedValue(null)
  images.mockResolvedValue([{ id: 8, type: 'banner', url: '/b' }])
  edit.mockResolvedValue({ ok: false })
  reading.mockImplementation(answers())
}
