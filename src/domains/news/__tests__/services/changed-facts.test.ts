/** What the automatic run may touch, and what a person's draft keeps. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory, recomposeStory } from '@news/services/composer'
import {
  answer,
  draftRow,
  failure,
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
  markAsked: vi.fn(),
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

describe('the automatic run over a held draft', () => {
  it('writes an untouched one again when the facts changed', async () => {
    repo.readStory.mockResolvedValue(held())

    expect(await composeStory(7)).toMatchObject({ status: 'stored' })
    expect(repo.replaceDraft.mock.calls[0][5]).toMatchObject({
      canPublish: true,
      isAutomatic: true,
      mark: { detail: 'new', kind: now },
    })
  })

  it('writes it once: the same facts again are left alone', async () => {
    repo.readStory.mockResolvedValue(
      held({ mark: { detail: 'new', kind: now } })
    )

    expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
    expect(write).not.toHaveBeenCalled()
  })

  it('pays nothing when only other values of the row moved', async () => {
    repo.readStory.mockResolvedValue(
      held({ mark: { detail: 'old', kind: now } })
    )

    await composeStory(7)

    expect(write).not.toHaveBeenCalled()
    expect(repo.markFacts).toHaveBeenCalledWith(
      3,
      { detail: 'new', kind: now },
      false,
      []
    )
  })

  it('writes again what an older way of writing told, warning nobody', async () => {
    const mark = { detail: 'old', kind: now.split(':')[1] }
    repo.readStory.mockResolvedValue(held({ mark }))
    expect(await composeStory(7)).toMatchObject({ status: 'stored' })

    repo.readStory.mockResolvedValue(held({ mark, isTouched: true }))
    expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
    expect(repo.markFacts).toHaveBeenCalledWith(3, expect.anything(), false, [])
  })

  it('puts the plain draft in place of outdated text no model rewrote', async () => {
    repo.readStory.mockResolvedValue(held())
    write.mockResolvedValue(failure('no-quota'))

    expect(await composeStory(7)).toMatchObject({ composedBy: 'template' })
    expect(repo.replaceDraft).toHaveBeenCalledTimes(1)
  })

  it('takes up a draft an earlier run left outdated under today mark', async () => {
    const mark = { detail: 'new', kind: now }
    repo.readStory.mockResolvedValue(held({ mark, isStale: true }))
    expect(await composeStory(7)).toMatchObject({ status: 'stored' })

    repo.readStory.mockResolvedValue(
      held({ mark, isStale: true, isTouched: true })
    )
    expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
    expect(write).toHaveBeenCalledTimes(1)
  })

  it('keeps text of the same facts, once, when no model answers', async () => {
    const mark = { detail: 'old', kind: now.split(':')[1] }
    repo.readStory.mockResolvedValue(held({ mark }))
    write.mockResolvedValue(failure('no-quota'))

    expect(await composeStory(7)).toMatchObject({ reason: 'no-model' })
    expect(repo.markFacts).toHaveBeenCalledWith(3, expect.anything(), false, [])
  })

  it('asks no model twice for the same facts, whatever became of it', async () => {
    first.mockResolvedValue(false)
    repo.readStory.mockResolvedValue(held())

    expect(await composeStory(7)).toMatchObject({ composedBy: 'template' })
    expect(first).toHaveBeenCalledWith(7, 'new')
    expect(write).not.toHaveBeenCalled()
  })

  it.each([{ isTouched: true }, { composedBy: 'person' as const }])(
    'only warns on a draft a person touched (%o)',
    async (over) => {
      repo.readStory.mockResolvedValue(held(over))

      expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
      expect(write).not.toHaveBeenCalled()
      expect(repo.replaceDraft).not.toHaveBeenCalled()
      expect(repo.markFacts).toHaveBeenCalledWith(
        3,
        expect.anything(),
        true,
        []
      )
    }
  )

  describe('when a source calls somebody dead', () => {
    const [row] = material().signals
    const signals = [
      { ...row, facts: { ...(row.facts as object), deceased: ['Emi Oka'] } },
    ]
    const doubt = expect.objectContaining({ code: 'deceased' })
    const gone = (over = {}) => ({ ...held(over), signals })

    it.each([
      { isTouched: true },
      { isTouched: true, mark: { detail: 'old', kind: factsMark(signals) } },
    ])('keeps a touched text and always says so (%o)', async (over) => {
      repo.readStory.mockResolvedValue(gone(over))

      expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
      expect(repo.markFacts.mock.calls[0][3]).toEqual([doubt])
    })

    it('puts the plain draft in place when no model answers', async () => {
      repo.readStory.mockResolvedValue(gone())
      write.mockResolvedValue(failure('no-provider'))

      expect(await composeStory(7)).toMatchObject({ composedBy: 'template' })
    })
  })

  it('leaves a touched placeholder to the person', async () => {
    repo.readStory.mockResolvedValue(
      held({ isPlaceholder: true, isTouched: true })
    )

    expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
  })
})

describe('a draft that tells an event as a premiere', () => {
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
    repo.readStory.mockResolvedValue(held())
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
      story(draftRow({ isPlaceholder: true, composedBy: 'template' }))
    )

    await recomposeStory(7)

    expect(repo.replaceDraft.mock.calls[0][5]).toMatchObject({
      canPublish: false,
      isAutomatic: false,
    })
  })

  it('marks the draft as theirs even when nothing is written', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))
    write.mockResolvedValue(failure('no-provider'))

    await recomposeStory(7)

    expect(repo.markAsked).toHaveBeenCalledWith(3)
  })
})
