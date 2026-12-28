/** What the automatic run may touch, and what a person's draft keeps. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory, recomposeStory } from '@news/services/composer'
import {
  answer,
  draftRow,
  story,
} from '@news/__tests__/services/composer-support'
import { material, signal } from '@news/__tests__/utils/story-material'
import { factsMark } from '@news/utils/facts-mark'

const repo = vi.hoisted(() => ({
  readStory: vi.fn(),
  insertDraft: vi.fn(),
  replaceDraft: vi.fn(),
  publishedToday: vi.fn(),
  markFacts: vi.fn(),
}))
const write = vi.hoisted(() => vi.fn())
const first = vi.hoisted(() => vi.fn())
const loaded = vi.hoisted(() => ({ facts: null as object | null }))

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/repositories/news-draft/repository', () => ({
  newsDraftRepository: repo,
}))
vi.mock('@news/cache/page-reading/cache', () => import('./page-reading-fake'))
vi.mock('@news/cache/compose-lock/cache', () => ({
  composeLock: {
    isFirstAsk: first,
    take: async () => 't',
    release: async () => {},
  },
}))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: write }))
vi.mock('@ai/agents/news-checker', () => ({
  checkNewsArticle: async () => ({ ok: false }),
}))
vi.mock('@news/services/news-artwork/service', () => ({
  newsArtworkService: { options: async () => [], context: async () => null },
}))
vi.mock('@news/services/public-change/service', () => ({
  newsPublicChange: vi.fn(),
}))
vi.mock('@news/services/composer/material', () => ({
  loadMaterial: async () =>
    material(
      loaded.facts ? { signals: [signal({ facts: loaded.facts })] } : {}
    ),
}))

const now = factsMark(material().signals)
/** A held draft, written from facts that have since changed. */
const held = (over: Parameters<typeof draftRow>[0] = {}) =>
  story(draftRow({ mark: { detail: 'old', kind: 'old' }, ...over }), {
    facts: 'new',
  })

beforeEach(() => {
  vi.resetAllMocks()
  loaded.facts = null
  first.mockResolvedValue(true)
  repo.replaceDraft.mockResolvedValue({ id: 3, slug: 'a' })
  write.mockResolvedValue(answer)
})

describe('the automatic run over a stored draft', () => {
  const kind = now.split(':')[1]
  const run = async (row: ReturnType<typeof held>) => {
    repo.readStory.mockResolvedValue(row)
    expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
    expect(write).not.toHaveBeenCalled()
    expect(repo.replaceDraft).not.toHaveBeenCalled()
  }

  it.each([
    {},
    { composedBy: 'template' as const },
    { composedBy: 'person' as const },
  ])('says that the facts changed and writes nothing (%o)', async (over) => {
    await run(held(over))
    expect(repo.markFacts).toHaveBeenCalledWith(
      3,
      { detail: 'new', kind: now },
      true,
      []
    )
  })

  it('says nothing twice of the same facts', async () => {
    await run(held({ mark: { detail: 'new', kind: now } }))
    expect(repo.markFacts).not.toHaveBeenCalled()
  })

  it.each([now, kind])('warns nobody of what is no news (%s)', async (was) => {
    await run(held({ mark: { detail: 'old', kind: was } }))
    expect(repo.markFacts).toHaveBeenCalledWith(
      3,
      { detail: 'new', kind: now },
      false,
      []
    )
  })

  it('says when a source calls somebody dead', async () => {
    const [row] = material().signals
    const facts = { ...(row.facts as object), deceased: ['Emi Oka'] }
    await run({ ...held(), signals: [{ ...row, facts }] })
    expect(repo.markFacts.mock.calls[0][3]).toEqual([
      expect.objectContaining({ code: 'deceased' }),
    ])
  })
})

describe('a new article that tells an event as a premiere', () => {
  const told = {
    ...answer,
    output: {
      ...answer.output,
      body: [
        {
          subheading: null,
          text: 'The new season is scheduled for July 2027.',
          factIds: ['f1'],
        },
      ],
    },
  }

  beforeEach(() => {
    loaded.facts = {
      labelled: true,
      events: ['new-season'],
      eventWork: 'Foo',
      eventSeason: '2',
      cast: ['Vera: Emi Oka'],
      dated: ['event|2027-07|Foo season 2'],
    }
    repo.readStory.mockResolvedValue(story())
    repo.insertDraft.mockResolvedValue({ id: 3, slug: 'a' })
  })

  it('is asked for once more', async () => {
    write.mockResolvedValueOnce(told).mockResolvedValue(answer)
    expect(await composeStory(7)).toMatchObject({ composedBy: 'model' })
    expect(write).toHaveBeenCalledTimes(2)
  })

  it('becomes the plain draft when it says so again', async () => {
    write.mockResolvedValue(told)
    expect(await composeStory(7)).toMatchObject({ composedBy: 'template' })
    expect(write).toHaveBeenCalledTimes(2)
  })
})

describe('a rewrite a person asked for', () => {
  it('never publishes, a placeholder included', async () => {
    repo.readStory.mockResolvedValue(
      story(draftRow({ composedBy: 'template' }))
    )
    await recomposeStory(7)
    expect(repo.replaceDraft.mock.calls[0][5]).toMatchObject({
      canPublish: false,
    })
  })
})
