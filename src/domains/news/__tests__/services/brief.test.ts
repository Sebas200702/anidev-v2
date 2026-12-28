import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  answer,
  draftRow,
  story,
} from '@news/__tests__/services/composer-support'
import { material, signal } from '@news/__tests__/utils/story-material'
import { composeStory } from '@news/services/composer'
import { factsMark } from '@news/utils/facts-mark'

const repo = vi.hoisted(() => ({
  readStory: vi.fn(),
  readCandidates: vi.fn(),
  linkMain: vi.fn(),
  insertDraft: vi.fn(),
  replaceDraft: vi.fn(),
  markFacts: vi.fn(),
}))
const write = vi.hoisted(() => vi.fn())
const held = vi.hoisted(() => ({ facts: {} as object }))

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/repositories/news-draft/repository', () => ({
  newsDraftRepository: repo,
}))
vi.mock('@news/cache/page-reading/cache', () => import('./page-reading-fake'))
vi.mock('@news/cache/compose-lock/cache', () => ({
  composeLock: {
    isFirstAsk: async () => true,
    take: async () => 'token',
    release: vi.fn(),
  },
}))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: write }))
vi.mock('@news/services/source-pages', () => ({
  hasArticlePage: () => true,
  readSourcePages: async () => ({ pages: [], isSuspicious: false }),
}))
vi.mock('@news/services/news-artwork/service', () => ({
  newsArtworkService: { options: async () => [], context: async () => null },
}))
vi.mock('@news/services/public-change/service', () => ({
  newsPublicChange: vi.fn(),
}))
vi.mock('@news/services/composer/material', () => ({
  loadMaterial: async () =>
    material({ signals: [signal({ facts: held.facts })] }),
}))

const season = {
  labelled: true,
  events: ['new-season'],
  eventWork: 'Foo',
  eventSeason: '2',
}

beforeEach(() => {
  vi.resetAllMocks()
  held.facts = season
  repo.readStory.mockResolvedValue(story())
  repo.insertDraft.mockResolvedValue({ id: 3, slug: 'brief' })
  repo.replaceDraft.mockResolvedValue({ id: 3, slug: 'brief' })
  write.mockResolvedValue(answer)
})

describe('a story of one sentence', () => {
  it('stays a brief and calls no model', async () => {
    expect(await composeStory(7)).toMatchObject({ needsFacts: true })
    expect(write).not.toHaveBeenCalled()
    const [, draft, decide] = repo.insertDraft.mock.calls[0]
    expect(draft).toMatchObject({
      title: 'Season 2 of Foo was announced',
      composedBy: 'template',
    })
    expect(decide({})).toEqual([{ code: 'no-facts', kind: 'brief' }])
  })

  it('becomes an article when more facts arrive', async () => {
    held.facts = { ...season, cast: ['Vera: Emi Oka'] }
    repo.readStory.mockResolvedValue(
      story(draftRow({ composedBy: 'template', isPlaceholder: true }))
    )
    expect(await composeStory(7)).toMatchObject({ composedBy: 'model' })
    expect(repo.replaceDraft).toHaveBeenCalledTimes(1)
  })

  it('replaces an untouched draft whose facts changed', async () => {
    const mark = { detail: 'old', kind: 'old' }
    repo.readStory.mockResolvedValue(story(draftRow({ mark })))
    expect(await composeStory(7)).toMatchObject({ needsFacts: true })
    expect(repo.replaceDraft).toHaveBeenCalledTimes(1)
  })

  it('replaces a draft still marked as told from other facts', async () => {
    const kind = factsMark([signal({ facts: held.facts })]).split(':')[1]
    const mark = { detail: 'old', kind }
    repo.readStory.mockResolvedValue(
      story(draftRow({ mark, isStale: true }), {
        signals: [signal({ facts: held.facts })],
      })
    )
    expect(await composeStory(7)).toMatchObject({ needsFacts: true })
  })

  it('keeps a good draft whose page is not read, warning nobody', async () => {
    const kind = factsMark([signal({ facts: held.facts })]).split(':')[1]
    const mark = { detail: 'old', kind }
    repo.readStory.mockResolvedValue(
      story(draftRow({ mark }), { signals: [signal({ facts: held.facts })] })
    )
    expect(await composeStory(7)).toMatchObject({ reason: 'too-few-facts' })
    expect(repo.markFacts).toHaveBeenCalledWith(3, expect.anything(), false, [])
  })

  it('never replaces what a person touched', async () => {
    const mark = { detail: 'old', kind: 'old' }
    repo.readStory.mockResolvedValue(story(draftRow({ mark, isTouched: true })))
    expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
    expect(repo.replaceDraft).not.toHaveBeenCalled()
  })
})

describe('a story the scraper could not link', () => {
  const candidates = { candidates: ['anime:1', 'manga:1'] }
  const both = (['anime', 'manga'] as const).map((type) => ({
    type,
    id: 1,
    title: 'Foo',
    format: null,
    start: null,
    isUpcoming: false,
  }))
  const unlinked = (facts: object) =>
    story(null, { signals: [signal({ facts: { ...facts, ...candidates } })] })

  it('is linked first and written with that link', async () => {
    held.facts = { ...season, cast: ['Vera: Emi Oka'] }
    const links = [{ type: 'anime', id: 1, confidence: 0.9, isMain: true }]
    repo.readStory
      .mockResolvedValueOnce(unlinked(held.facts))
      .mockResolvedValue({ ...unlinked(held.facts), links, shown: 'linked' })
    repo.readCandidates.mockResolvedValue({ found: both, kin: [] })
    repo.linkMain.mockResolvedValue(true)

    await composeStory(7)
    expect(repo.linkMain).toHaveBeenCalledWith(
      7,
      { type: 'anime', id: 1 },
      false
    )
    expect(repo.insertDraft.mock.calls[0][3].shown).toBe('linked')
  })

  it('says which ones it could be when nothing decides', async () => {
    held.facts = { labelled: true, events: ['ending'], eventWork: 'Foo' }
    repo.readStory.mockResolvedValue(unlinked(held.facts))
    repo.readCandidates.mockResolvedValue({ found: both, kin: [] })

    await composeStory(7)
    expect(repo.linkMain).not.toHaveBeenCalled()
    const [, , decide] = repo.insertDraft.mock.calls[0]
    expect(decide({})[1]).toMatchObject({
      code: 'no-entry',
      detail: expect.stringContaining('Foo (anime), or Foo (manga)'),
    })
  })
})
