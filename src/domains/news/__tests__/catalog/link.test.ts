import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoryRecord } from '@news/repositories/news-draft'
import { linkStory } from '@news/services/composer/link'

const fake = vi.hoisted(() => ({
  find: vi.fn(),
  linkMain: vi.fn(),
  readStory: vi.fn(),
}))
vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))
vi.mock('@news/services/subject-lookup', () => ({ findSubject: fake.find }))
vi.mock('@news/repositories/news-draft', () => ({
  newsDraftRepository: {
    linkMain: fake.linkMain,
    readStory: fake.readStory,
  },
}))

const story = {
  id: 19,
  type: 'obituary',
  links: [],
  signals: [
    {
      sourceName: 'Anime News Network',
      title: 'x',
      facts: { events: ['death'], eventWork: 'Hideshi Hino' },
    },
  ],
} as unknown as StoryRecord
const hino = { type: 'staff', id: 4735, name: 'Hino, Hideshi', year: 1946 }

beforeEach(() => {
  vi.resetAllMocks()
  fake.linkMain.mockResolvedValue(true)
})

describe('linkStory for news about a person', () => {
  it('links the sure one as sure', async () => {
    fake.find.mockResolvedValue([{ ...hino, match: 'sure' }])
    await linkStory(story)
    const entry = { type: 'staff', id: 4735 }
    expect(fake.linkMain).toHaveBeenCalledWith(19, entry, true)
  })

  it('leaves a possible one to be confirmed', async () => {
    fake.find.mockResolvedValue([{ ...hino, match: 'possible' }])
    await linkStory(story)
    expect(fake.linkMain.mock.calls[0][2]).toBe(false)
  })

  it('links none of several namesakes and says so', async () => {
    const other = { ...hino, id: 9, match: 'possible' }
    fake.find.mockResolvedValue([{ ...hino, match: 'possible' }, other])
    const { unclear } = await linkStory(story)
    expect(unclear).toMatch(/2 people in the catalog are named Hino/)
    expect(fake.linkMain).not.toHaveBeenCalled()
  })

  it('writes on when the catalog cannot be read', async () => {
    fake.find.mockRejectedValue(new Error('down'))
    expect(await linkStory(story)).toEqual({ story })
  })
})
