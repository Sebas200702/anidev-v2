import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory, recomposeStory } from '@news/services/composer'
import {
  answer,
  draftRow,
  story,
} from '@news/__tests__/services/composer-support'
import { material, signal } from '@news/__tests__/utils/story-material'
import type { Evidence } from '@news/repositories/news-draft'
import type { Doubt } from '@news/utils/news-doubts'

let headline = ''
const env = vi.hoisted(() => ({
  NEWS_AUTO_PUBLISH: 'true' as string | undefined,
}))
const repo = vi.hoisted(() => ({
  readStory: vi.fn(),
  insertDraft: vi.fn(),
  replaceDraft: vi.fn(),
  publishedToday: vi.fn(),
}))
const images = vi.hoisted(() => vi.fn())
const reading = vi.hoisted(() => vi.fn())
const changed = vi.hoisted(() => vi.fn())
const write = vi.hoisted(() => vi.fn())

vi.mock('@config/env', () => ({ env }))
vi.mock('@news/repositories/news-draft/repository', () => ({
  newsDraftRepository: repo,
}))
vi.mock('@news/cache/compose-lock/cache', () => ({
  composeLock: { take: async () => 't', release: async () => {} },
}))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: write }))
vi.mock('@news/services/composer/material', () => ({
  loadMaterial: async () =>
    material(headline ? { signals: [signal({ title: headline })] } : {}),
}))
vi.mock('@news/services/news-artwork/service', () => ({
  newsArtworkService: { options: images },
}))
vi.mock('@ai/agents/news-checker', () => ({ checkNewsArticle: reading }))
vi.mock('@news/services/public-change/service', () => ({
  newsPublicChange: changed,
}))

const sure = { type: 'anime', id: 10, confidence: 1, isMain: true }
const evidence: Evidence = {
  isStillShown: true,
  hasSureMain: true,
  isAdult: false,
  publishedToday: 0,
}
/** What the repository would decide inside its transaction. */
let decided: Doubt[] = []
const store = async (decide: (seen: Evidence) => Doubt[], seen = evidence) => {
  decided = decide(seen)
  return { id: 3, slug: 'a', isPublished: decided.length === 0 }
}

beforeEach(() => {
  vi.clearAllMocks()
  env.NEWS_AUTO_PUBLISH = 'true'
  headline = ''
  repo.readStory.mockResolvedValue({
    ...story(),
    type: 'announcement',
    shown: 'f',
    links: [sure],
  })
  repo.insertDraft.mockImplementation((_, __, decide) => store(decide))
  repo.replaceDraft.mockImplementation((...args) => store(args[4]))
  write.mockResolvedValue(answer)
  repo.publishedToday.mockResolvedValue(0)
  images.mockResolvedValue([{ id: 8, type: 'banner', url: '/b' }])
  reading.mockResolvedValue({
    ok: true,
    output: { agrees: true, findings: [] },
  })
})

describe('the gate of a new draft', () => {
  it('pays no second reading once the daily limit is used', async () => {
    repo.publishedToday.mockResolvedValue(10)
    repo.insertDraft.mockImplementation((_, __, decide) =>
      store(decide, { ...evidence, publishedToday: 10 })
    )

    const result = await composeStory(7)

    expect(reading).not.toHaveBeenCalled()
    expect(result).toMatchObject({ isPublished: false })
    expect(decided.map((d) => d.code)).toEqual(['daily-limit'])
  })

  it('publishes a clean article and clears its public pages', async () => {
    const result = await composeStory(7)

    expect(result).toMatchObject({ status: 'stored', isPublished: true })
    expect(changed).toHaveBeenCalledWith(expect.objectContaining({ id: 3 }))
    expect(repo.insertDraft.mock.calls[0][1].body).toContainEqual({
      type: 'artwork',
      place: 'opening',
      mediaId: 8,
    })
    expect(images).toHaveBeenCalledWith(sure)
  })

  it.each([undefined, 'TRUE', '1', 'yes'])(
    'waits for a person with the switch at %s',
    async (value) => {
      env.NEWS_AUTO_PUBLISH = value
      await composeStory(7)

      expect(decided).toEqual([{ code: 'auto-off' }])
      expect(changed).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['no-reading', () => reading.mockResolvedValue({ ok: false })],
    ['error', () => images.mockRejectedValue(new Error('down'))],
  ])('holds with %s', async (code, arrange) => {
    arrange()
    await composeStory(7)

    expect(decided.map((doubt) => doubt.code)).toContain(code)
    expect(changed).not.toHaveBeenCalled()
  })

  it('holds a date that only the headline gives', async () => {
    write.mockResolvedValue({
      ...answer,
      output: {
        ...answer.output,
        standfirst: 'It opens on March 3, 2031.',
      },
    })
    headline = 'Frieren opens March 3, 2031'
    await composeStory(7)

    expect(decided).toContainEqual({
      code: 'headline',
      kind: 'date',
      quote: 'March 3, 2031',
    })
  })

  it('never publishes a rewrite an editor asked for', async () => {
    env.NEWS_AUTO_PUBLISH = 'true'
    repo.readStory.mockResolvedValue({
      ...story(draftRow()),
      type: 'announcement',
      shown: 'f',
      links: [sure],
    })
    repo.replaceDraft.mockImplementation(async (...args) => {
      decided = args[4](evidence)
      return { id: 3, slug: 'a', isPublished: false }
    })

    await recomposeStory(7)

    expect(args(repo.replaceDraft)[5]).toMatchObject({ canPublish: false })
    expect(changed).not.toHaveBeenCalled()
  })
})

const args = (mock: ReturnType<typeof vi.fn>) => mock.mock.calls[0]
