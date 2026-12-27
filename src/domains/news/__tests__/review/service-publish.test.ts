import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  article,
  changed,
  input,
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
  },
}))
vi.mock('@news/services/composer', async () => ({
  recomposeStory: (await import('./service-support')).recompose,
}))
vi.mock('@news/services/review/after-change', async () => ({
  afterPublicChange: (await import('./service-support')).changed,
}))

const { reviewService } = await import('@news/services/review')

beforeEach(resetMocks)

describe('publish', () => {
  it('stamps the editor', async () => {
    const result = await reviewService.publish(7, input, 'ed-1')
    expect(result.ok).toBe(true)
    expect(written().publish).toEqual({ approvedBy: 'ed-1' })
    expect(changed).toHaveBeenCalledOnce()
  })

  it.each([
    ['another language', { language: 'es' }, false, 'language'],
    ['an adult entry', {}, true, 'adult'],
  ])('refuses %s', async (_, patch, isAdult, reason) => {
    repo.readArticle.mockResolvedValue({ ...article, ...patch })
    repo.hasAdultLink.mockResolvedValue(isAdult)
    const result = await reviewService.publish(7, input, 'ed-1')
    expect(result).toMatchObject({ ok: false, reason })
    expect(repo.write).not.toHaveBeenCalled()
  })

  it.each([
    ['title', { title: '  ' }],
    ['body', { blocks: [{ type: 'heading' as const, text: 'H' }] }],
  ])('refuses an empty %s', async (_, patch) => {
    const result = await reviewService.publish(
      7,
      { ...input, ...patch },
      'ed-1'
    )
    expect(result).toMatchObject({ ok: false, reason: 'empty' })
    expect(repo.write).not.toHaveBeenCalled()
  })

  it('asks before publishing over warnings', async () => {
    const checkFlags = [{ kind: 'date', text: '', block: 0 }]
    repo.readArticle.mockResolvedValue({ ...article, checkFlags })
    const asked = await reviewService.publish(7, input, 'ed-1')
    expect(asked).toMatchObject({
      ok: false,
      reason: 'confirm-warnings',
      warnings: 1,
    })
    expect(repo.write).not.toHaveBeenCalled()
    const done = await reviewService.publish(
      7,
      { ...input, confirmWarnings: true },
      'ed-1'
    )
    expect(done.ok).toBe(true)
  })
})
