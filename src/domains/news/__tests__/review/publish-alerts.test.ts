/** Publishing over alerts needs a yes to the alerts of that exact version. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { article, asShown, repo, resetMocks, written } from './service-support'

const sources = vi.fn()
vi.mock('@news/repositories/news-review', async () => ({
  newsReviewRepository: (await import('./service-support')).repo,
}))
vi.mock('@news/services/review/source-check', () => ({
  checkSources: (...args: unknown[]) => sources(...args),
}))
vi.mock('@news/services/review-alerts/candidates', () => ({
  loadCandidates: async () => [],
}))
vi.mock('@news/services/news-artwork', () => ({
  newsArtworkService: { options: async () => [] },
}))
vi.mock('@news/services/public-change/service', async () => ({
  newsPublicChange: (await import('./service-support')).changed,
}))

const { publishArticle } = await import('@news/services/review/publish')

const grave = { code: 'type', kind: 'death' }
const none = { changed: [], unchecked: [] }
const publish = (more: object = {}) =>
  publishArticle(7, { ...asShown, ...more }, 'ed-1')

beforeEach(() => {
  resetMocks()
  repo.readSignals.mockResolvedValue([])
  sources.mockReset().mockResolvedValue(none)
})

const digestOf = async (more: object = {}) => {
  const result = await publish(more)
  if (result.ok || !result.digest) throw new Error('expected alerts')
  return result
}

describe('publish with blocking alerts', () => {
  beforeEach(() => {
    repo.readArticle.mockResolvedValue({ ...article, doubts: [grave] })
  })

  it('answers the alerts and writes nothing', async () => {
    const result = await digestOf()
    expect(result.reason).toBe('confirm-alerts')
    expect(result.alerts?.join()).toMatch(/death/i)
    expect(repo.write).not.toHaveBeenCalled()
  })

  it('publishes on the matching yes and records it', async () => {
    const { digest, alerts } = await digestOf()
    expect((await publish({ acknowledged: digest })).ok).toBe(true)
    expect(written().publish.details).toMatchObject({ acknowledged: alerts })
  })

  it('asks again for a yes to other alerts', async () => {
    const { digest } = await digestOf()
    const doubts = [grave, { code: 'contact' }]
    repo.readArticle.mockResolvedValue({ ...article, doubts })
    const again = await digestOf({ acknowledged: digest })
    expect(again.digest).not.toBe(digest)
    expect(repo.write).not.toHaveBeenCalled()
  })
})

describe('publish when a source moved on', () => {
  const url = 'https://animecorner.me/a'

  it.each(['changed', 'gone'])('tells a page that is %s', async (state) => {
    sources.mockResolvedValue({ changed: [{ url, state }], unchecked: [] })
    const { digest, alerts } = await digestOf()
    expect(alerts?.join()).toContain(url)
    expect((await publish({ acknowledged: digest })).ok).toBe(true)
    expect(written().publish.details.sources).toEqual({
      changed: [{ url, state }],
      unchecked: [],
    })
  })

  it('publishes and records what could not be checked', async () => {
    sources.mockResolvedValue({ changed: [], unchecked: [url] })
    expect((await publish()).ok).toBe(true)
    expect(written().publish.details.sources.unchecked).toEqual([url])
  })
})
