/** Fakes around the gate: everything is in order until a spec changes it. */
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
export const reading = vi.fn()
export const changed = vi.fn()
export const write = vi.fn()
/** The pages of the story, and what the first reader says of them. */
export const readSourcePages = vi.fn()
export const readNewsSources = vi.fn()
export const readMainClaim = vi.fn()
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
const told = 'Sousou no Frieren premieres on January 15, 2027'
/** Every sentence names what the page gives. */
export const supported = {
  ...answer,
  output: {
    headline: told,
    standfirst: `${told}.`,
    body: [{ subheading: null, text: `${told}.`, factIds: ['f1'] }],
  },
}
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
  decided: [] as Doubt[],
}

const signalsNow = () => {
  if (state.facts) return [signal({ facts: state.facts })]
  return state.isAlone ? [signal()] : twoOutlets()
}

export const loadMaterial = async () => material({ signals: signalsNow() })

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
  readMainClaim.mockResolvedValue(null)
  readNewsSources.mockResolvedValue({
    main: claim,
    claims: [claim, director],
    provider: 'groq',
  })
  repo.publishedToday.mockResolvedValue(0)
  images.mockResolvedValue([{ id: 8, type: 'banner', url: '/b' }])
  reading.mockResolvedValue({
    ok: true,
    provider: 'cloudflare',
    output: { agrees: true, wrong: [] },
  })
}
