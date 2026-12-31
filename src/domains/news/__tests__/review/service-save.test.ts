import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  article,
  changed,
  images,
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
    context: async () => null,
  },
}))
// The catalog shows nothing the story does not link.
vi.mock('@news/services/news-subjects', () => ({
  newsSubjectService: { get: async () => null },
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

describe('save', () => {
  it('never publishes, and keeps the writer when no text changed', async () => {
    const result = await reviewService.save(7, input)
    expect(result.ok).toBe(true)
    expect(written().values.composedBy).toBe('model')
    expect(written().publish).toBeUndefined()
    expect(changed).not.toHaveBeenCalled()
  })

  it('credits a person for changed text and keeps the model name', async () => {
    await reviewService.save(7, { ...input, title: 'Mine' })
    expect(written().values.composedBy).toBe('person')
    expect(written().values).not.toHaveProperty('modelName')
  })

  it('refuses a stale version without writing', async () => {
    const result = await reviewService.save(7, { ...input, version: 'v0' })
    expect(result).toMatchObject({ ok: false, reason: 'stale' })
    expect(repo.write).not.toHaveBeenCalled()
  })

  it('reports a version lost between read and write as stale', async () => {
    repo.write.mockResolvedValue(null)
    const result = await reviewService.save(7, input)
    expect(result).toMatchObject({ ok: false, reason: 'stale' })
    expect(changed).not.toHaveBeenCalled()
  })

  it('refuses a discarded article', async () => {
    repo.readArticle.mockResolvedValue({ ...article, status: 'discarded' })
    const result = await reviewService.save(7, input)
    expect(result).toMatchObject({ ok: false, reason: 'status' })
  })

  it('refuses an entry neither linked nor in the catalog', async () => {
    const result = await reviewService.save(7, {
      ...input,
      entry: { type: 'anime', id: 999 },
    })
    expect(result).toMatchObject({ ok: false, reason: 'entry' })
    expect(repo.write).not.toHaveBeenCalled()
  })

  it.each([
    [{ opening: 555 }],
    [{ inline: [100, 555] }],
    [{ inline: [100, 100] }],
    [{ entry: null, opening: 100 }],
  ])('refuses artwork that is not of the entry: %j', async (choice) => {
    images.mockImplementation(async (entry) => (entry ? [{ id: 100 }] : []))
    const result = await reviewService.save(7, { ...input, ...choice })
    expect(result).toMatchObject({ ok: false, reason: 'artwork' })
    expect(repo.write).not.toHaveBeenCalled()
  })

  it('stores only the artwork sent, by id', async () => {
    await reviewService.save(7, input)
    expect(written().values.body).not.toContainEqual(
      expect.objectContaining({ type: 'artwork' })
    )
    repo.write.mockClear()
    await reviewService.save(7, { ...input, opening: 100, inline: [101] })
    expect(written().values.body).toEqual([
      article.body[0],
      article.body[1],
      { type: 'artwork', place: 'opening', mediaId: 100 },
      { type: 'artwork', place: 'inline', mediaId: 101 },
    ])
    expect(written().values.composedBy).toBe('model')
  })

  it('drops a paragraph without words and keeps the other blocks', async () => {
    await reviewService.save(7, { ...input, blocks: [] })
    expect(written().values.body).toEqual([article.body[1]])
  })

  it('forgets a doubt about words that are gone', async () => {
    const doubts = [{ code: 'reading', quote: 'Text' }, { code: 'type' }]
    repo.readArticle.mockResolvedValue({ ...article, doubts })
    await reviewService.save(7, {
      ...input,
      blocks: [{ text: 'Other', from: 0 }],
    })
    expect(written().values.doubts).toEqual([
      { code: 'type' },
      { code: 'unsupported', kind: 'unchecked', quote: 'Other' },
    ])
  })

  it('writes the link only when the choice changed', async () => {
    await reviewService.save(7, input)
    expect(written().link).toBeUndefined()
    repo.write.mockClear()
    await reviewService.save(7, { ...input, entry: null })
    expect(written().link).toEqual({ entry: null })
  })

  it('clears the caches after a published correction', async () => {
    repo.readArticle.mockResolvedValue({ ...article, status: 'published' })
    changed.mockResolvedValue('failed')
    const result = await reviewService.save(7, input)
    expect(result).toMatchObject({ ok: true, purge: 'failed' })
    expect(changed).toHaveBeenCalledWith({ id: 7, slug: 'title' })
  })
})
