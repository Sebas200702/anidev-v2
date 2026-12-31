import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ownsArtwork } from '@news/services/review/checks'
import { images, input, link, repo, resetMocks } from './service-support'

vi.mock('@news/repositories/news-review', async () => ({
  newsReviewRepository: (await import('./service-support')).repo,
}))
vi.mock('@news/services/news-artwork', async () => ({
  newsArtworkService: {
    options: (await import('./service-support')).images,
    context: async () => null,
  },
}))

const suggested = { ...link, confidence: 0.85 }
const none = { ...input, entry: null, opening: 100 }

describe('artwork of a suggested entry', () => {
  beforeEach(() => {
    resetMocks()
    repo.readLinks.mockResolvedValue([suggested])
  })

  it('is saved while the entry waits for a person', async () => {
    await expect(ownsArtwork(none, 3)).resolves.toBe(true)
    expect(images).toHaveBeenCalledWith(suggested)
  })

  it('is not saved for a story whose sure entry was taken away', async () => {
    repo.readLinks.mockResolvedValue([link])
    images.mockImplementation(async (entry) => (entry ? [{ id: 100 }] : []))
    await expect(ownsArtwork(none, 3)).resolves.toBe(false)
  })
})
