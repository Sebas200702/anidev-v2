import { beforeEach, describe, expect, it, vi } from 'vitest'
import { article, input, repo, resetMocks } from './service-support'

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

describe('save of a published article', () => {
  const published = { ...article, status: 'published' }
  const flagged = {
    ...published,
    checkFlags: [{ kind: 'date', text: '', block: 0 }],
  }

  it.each([
    ['another language', { language: 'es' }, false, {}, 'language'],
    ['an adult entry', {}, true, {}, 'adult'],
    ['no paragraph', {}, false, { blocks: [] }, 'empty'],
  ] as const)('refuses %s', async (_, patch, isAdult, edit, reason) => {
    repo.readArticle.mockResolvedValue({ ...published, ...patch })
    repo.hasAdultLink.mockResolvedValue(isAdult)
    const result = await reviewService.save(7, {
      ...input,
      ...(edit as Partial<typeof input>),
    })
    expect(result).toMatchObject({ ok: false, reason })
    expect(repo.write).not.toHaveBeenCalled()
  })

  it('asks before saving over warnings', async () => {
    repo.readArticle.mockResolvedValue(flagged)
    const asked = await reviewService.save(7, input)
    expect(asked).toMatchObject({ ok: false, reason: 'confirm-warnings' })
    const done = await reviewService.save(7, {
      ...input,
      confirmWarnings: true,
    })
    expect(done.ok).toBe(true)
  })
})
