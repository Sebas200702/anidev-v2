import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  article,
  changed,
  recompose,
  repo,
  resetMocks,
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

describe('status changes', () => {
  it.each([
    ['discard', 'draft', 'discarded'],
    ['restore', 'discarded', 'draft'],
    ['unpublish', 'published', 'draft'],
  ] as const)('%s moves %s to %s', async (action, from, to) => {
    repo.readArticle.mockResolvedValue({ ...article, status: from })
    const result = await reviewService[action](7, 'v1', 'ed-1')
    expect(result.ok).toBe(true)
    expect(repo.transition).toHaveBeenCalledWith(7, 'v1', from, to, 'ed-1')
    expect(changed).toHaveBeenCalledTimes(action === 'unpublish' ? 1 : 0)
  })

  it('answers the new version, so an Undo can restore', async () => {
    repo.readArticle.mockResolvedValue({ ...article, status: 'draft' })
    repo.transition.mockResolvedValue({ id: 7, slug: 'a', version: 'v2' })

    expect(await reviewService.discard(7, 'v1')).toMatchObject({
      ok: true,
      version: 'v2',
    })
  })

  it.each([
    ['discard', 'published'],
    ['restore', 'draft'],
    ['unpublish', 'draft'],
  ] as const)('%s is refused from %s', async (action, from) => {
    repo.readArticle.mockResolvedValue({ ...article, status: from })
    const result = await reviewService[action](7, 'v1')
    expect(result).toMatchObject({ ok: false, reason: 'status' })
    expect(repo.transition).not.toHaveBeenCalled()
  })

  it('refuses a stale version', async () => {
    const result = await reviewService.discard(7, 'v0')
    expect(result).toMatchObject({ ok: false, reason: 'stale' })
  })
})

describe('rewrite', () => {
  it('rewrites an untouched machine draft', async () => {
    expect((await reviewService.rewrite(7, 'v1', false)).ok).toBe(true)
    expect(recompose).toHaveBeenCalledWith(3, {
      overwrite: false,
      version: 'v1',
    })
  })

  it.each([{ composedBy: 'person' }, { approvedAt: '2026-12-01' }])(
    'asks before replacing %j',
    async (patch) => {
      repo.readArticle.mockResolvedValue({ ...article, ...patch })
      const asked = await reviewService.rewrite(7, 'v1', false)
      expect(asked).toMatchObject({ ok: false, reason: 'confirm-overwrite' })
      expect(recompose).not.toHaveBeenCalled()
      await reviewService.rewrite(7, 'v1', true)
      expect(recompose).toHaveBeenCalledWith(3, {
        overwrite: true,
        version: 'v1',
      })
    }
  )

  it.each(['published', 'discarded'])('is refused when %s', async (status) => {
    repo.readArticle.mockResolvedValue({ ...article, status })
    const result = await reviewService.rewrite(7, 'v1', true)
    expect(result).toMatchObject({ ok: false, reason: 'status' })
    expect(recompose).not.toHaveBeenCalled()
  })
})

describe('rewrite of a draft saved meanwhile', () => {
  it('answers stale', async () => {
    recompose.mockResolvedValue({ status: 'skipped', reason: 'changed' })
    const result = await reviewService.rewrite(7, 'v1', false)
    expect(result).toMatchObject({ ok: false, reason: 'stale' })
  })
})
