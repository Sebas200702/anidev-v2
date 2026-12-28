import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  article,
  changed,
  asShown,
  repo,
  resetMocks,
  written,
} from './service-support'

vi.mock('@news/repositories/news-review', async () => ({
  newsReviewRepository: (await import('./service-support')).repo,
}))
vi.mock('@news/services/news-artwork', async () => ({
  newsArtworkService: {
    options: (await import('./service-support')).images,
    context: async () => null,
  },
}))
vi.mock('@news/services/composer', async () => ({
  recomposeStory: (await import('./service-support')).recompose,
}))
vi.mock('@news/services/review/source-check', () => ({
  checkSources: async () => ({ changed: [], unchecked: [] }),
}))
vi.mock('@news/services/review-alerts/candidates', () => ({
  loadCandidates: async () => [],
}))
vi.mock('@news/services/public-change/service', async () => ({
  newsPublicChange: (await import('./service-support')).changed,
}))

const { reviewService } = await import('@news/services/review')

beforeEach(resetMocks)

describe('publish', () => {
  it('stamps the editor and changes no text', async () => {
    const result = await reviewService.publish(7, asShown, 'ed-1')
    expect(result.ok).toBe(true)
    expect(written()).toEqual({
      id: 7,
      version: 'v1',
      publish: {
        approvedBy: 'ed-1',
        shown: asShown.shown,
        details: {
          acknowledged: [],
          sources: { changed: [], unchecked: [] },
        },
      },
    })
    expect(changed).toHaveBeenCalledOnce()
  })

  it.each([
    ['another language', { language: 'es' }, false, 'language'],
    ['an adult entry', {}, true, 'adult'],
    ['an empty title', { title: '  ' }, false, 'empty'],
    ['no paragraph', { body: [article.body[1]] }, false, 'empty'],
    ['a published article', { status: 'published' }, false, 'status'],
  ])('refuses %s', async (_, patch, isAdult, reason) => {
    repo.readArticle.mockResolvedValue({ ...article, ...patch })
    repo.hasAdultLink.mockResolvedValue(isAdult)
    const result = await reviewService.publish(7, asShown, 'ed-1')
    expect(result).toMatchObject({ ok: false, reason })
    expect(repo.write).not.toHaveBeenCalled()
  })

  it('asks before publishing over warnings', async () => {
    const checkFlags = [{ kind: 'name', text: '', block: 0 }]
    repo.readArticle.mockResolvedValue({ ...article, checkFlags })
    const asked = await reviewService.publish(7, asShown, 'ed-1')
    expect(asked).toMatchObject({
      ok: false,
      reason: 'confirm-warnings',
      warnings: 1,
    })
    expect(repo.write).not.toHaveBeenCalled()
    const done = await reviewService.publish(
      7,
      { ...asShown, confirmWarnings: true },
      'ed-1'
    )
    expect(done.ok).toBe(true)
  })

  it('is stale when the story gained sources or links', async () => {
    repo.write.mockResolvedValue('changed')
    const result = await reviewService.publish(7, asShown, 'ed-1')
    expect(result).toMatchObject({
      ok: false,
      reason: 'stale',
      message: expect.stringMatching(/sources or links.*reload/i),
    })
    expect(changed).not.toHaveBeenCalled()
  })
})
