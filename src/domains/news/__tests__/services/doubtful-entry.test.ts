/** An entry that is only likely lends nothing to an article nobody reviews. */
import './gate-mocks'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import { withSureLinks } from '@news/services/composer/sure-links'
import type { Doubt } from '@news/utils/news-doubts'
import { animeEntry, material } from '@news/__tests__/utils/story-material'
import { story } from './composer-support'
import {
  authorNewsArticle,
  context,
  env,
  evidence,
  images,
  reading,
  repo,
  reset,
  state,
  sure,
} from './gate-fakes'

const loaded = vi.hoisted(() => vi.fn())
vi.mock('@news/services/composer/material', () => ({ loadMaterial: loaded }))

const LIKELY = { ...sure, id: 77, confidence: 0.85 }
const row = (links: object[]) =>
  ({
    ...story(),
    links,
  }) as unknown as Parameters<typeof withSureLinks>[0]['story']

beforeEach(() => {
  reset()
  // As the real one: an entry for every link it is given.
  loaded.mockImplementation(async ({ links }: { links: object[] }) =>
    material({
      entries: links.map(() =>
        animeEntry({ data: { title: 'Wrong Work', studios: ['Wrong Studio'] } })
      ),
    })
  )
  repo.readStory.mockResolvedValue(row([LIKELY]))
  repo.insertDraft.mockImplementation(async (_, __, decide) => {
    state.decided = decide({ ...evidence, hasSureMain: false }) as Doubt[]
    return { id: 3, slug: 'a', isPublished: state.decided.length === 0 }
  })
})

describe('an entry that is only likely', () => {
  it('is left out whole: facts, picture and lists', async () => {
    expect(await composeStory(7)).toMatchObject({ isPublished: true })
    const [, draft, , options] = repo.insertDraft.mock.calls[0]
    const given = [draft, authorNewsArticle.mock.calls, reading.mock.calls]
    expect(JSON.stringify(given)).not.toContain('Wrong')
    expect(images).not.toHaveBeenCalled()
    expect(context).not.toHaveBeenCalled()
    expect(options.notes).toEqual([
      { code: 'no-entry', detail: 'anime 77 is only likely (0.85)' },
    ])
  })

  it('still serves a draft a person reviews', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    await composeStory(7)
    expect(images).toHaveBeenCalled()
    expect(state.decided.map(({ code }) => code)).toContain('no-entry')
  })
})

describe('withSureLinks', () => {
  it('keeps the reason candidates gave none', () => {
    const unclear = 'It could be A or B'
    expect(withSureLinks({ story: row([]), unclear })).toEqual({
      story: row([]),
      notes: [{ code: 'no-entry', detail: unclear }],
    })
  })
  it('drops a likely one beside a sure main one, with no note', () => {
    const second = { ...LIKELY, isMain: false }
    const { story: left, notes } = withSureLinks({ story: row([sure, second]) })
    expect({ links: left.links, notes }).toEqual({ links: [sure], notes: [] })
  })
})
