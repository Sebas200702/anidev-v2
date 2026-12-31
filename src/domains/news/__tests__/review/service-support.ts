/** Mocks and fixtures of the review service specs. */
import { vi } from 'vitest'

export const repo = {
  readArticle: vi.fn(),
  readLinks: vi.fn(),
  readSignals: vi.fn(),
  hasAdultLink: vi.fn(),
  write: vi.fn(),
  transition: vi.fn(),
}
export const images = vi.fn()
export const changed = vi.fn()
export const recompose = vi.fn()

export const article = {
  id: 7,
  storyId: 3,
  language: 'en',
  status: 'draft',
  composedBy: 'model',
  modelName: 'p/m',
  slug: 'title',
  title: 'Title',
  standfirst: 'Standfirst',
  body: [
    { type: 'paragraph', text: 'Text' },
    { type: 'trailer', youtubeId: 'abcdefghijk' },
  ],
  checkFlags: [],
  doubts: [],
  publishedAt: null,
  approvedAt: null,
  updatedAt: 'v1',
  type: 'trailer',
}

export const input = {
  title: 'Title',
  standfirst: 'Standfirst',
  blocks: [{ text: 'Text', from: 0 }],
  entry: { type: 'anime' as const, id: 10 },
  opening: null as number | null,
  inline: [] as number[],
  version: 'v1',
}

export const asShown = { version: 'v1', shown: 'a'.repeat(32) }

export const link = {
  type: 'anime',
  id: 10,
  confidence: 1,
  isMain: true,
}

export const written = () => repo.write.mock.calls[0][0]

export const resetMocks = () => {
  vi.clearAllMocks()
  repo.readArticle.mockResolvedValue(article)
  repo.readLinks.mockResolvedValue([link])
  repo.readSignals.mockResolvedValue([])
  repo.hasAdultLink.mockResolvedValue(false)
  repo.write.mockResolvedValue({ id: 7, slug: 'title' })
  repo.transition.mockResolvedValue({ id: 7, slug: 'title' })
  images.mockResolvedValue([{ id: 100 }, { id: 101 }, { id: 102 }])
  changed.mockResolvedValue('purged')
  recompose.mockResolvedValue({ status: 'stored' })
}
