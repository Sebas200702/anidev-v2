/**
 * Unit tests for feedback on a multi-anime hash answer (S19): the user's pick
 * is a `confirm` for one candidate; nothing is learned automatically.
 *
 * @module domains/search/__tests__/services/image-search-feedback-multi
 */
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'http://localhost:4321' },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))

const { attachFeedbackToken, submitFeedback } = await import(
  '@search/services/image-search/feedback'
)

const hashes = {
  sha256: 'b'.repeat(64),
  variants: [{ label: 'original' as const, phash: 5n, dhash: 6n }],
  lowInformation: false,
}
const multi = (): ImageSearchResult => ({
  layer: 'hash',
  confident: false,
  layersTried: ['hash'],
  results: [{ malId: 1 }, { malId: 2 }] as never,
  traceMoe: null,
  detections: [],
  llmHint: null,
  candidateGroups: [
    { franchise: 'A', results: [{ malId: 1 }, { malId: 2 }] as never },
  ],
})
const payload = {
  sha256: 'b'.repeat(64),
  phash: '5',
  dhash: '6',
  malId: null,
  candidateMalIds: [1, 2],
  layer: 'hash',
  lowInformation: false,
}

describe('feedback on a multi-anime answer (S19)', () => {
  const cacheSet = vi.fn()
  const cacheGet = vi.fn()
  const repo = {
    confirm: vi.fn(),
    correct: vi.fn(),
    reject: vi.fn(),
    isEligibleAnime: vi.fn(),
  }
  beforeEach(() => {
    vi.clearAllMocks()
    cacheSet.mockResolvedValue(undefined)
    cacheGet.mockResolvedValue(payload)
    repo.confirm.mockResolvedValue(undefined)
  })

  it('stores no single anime and the candidate ids in the token payload', async () => {
    attachFeedbackToken(
      multi(),
      { bytes: new Uint8Array([1]) },
      { hashes },
      { cacheSet }
    )
    await vi.waitFor(() =>
      expect(cacheSet).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ malId: null, candidateMalIds: [1, 2] }),
        expect.anything()
      )
    )
  })

  it('confirms the picked candidate', async () => {
    await submitFeedback(
      { token: 't', verdict: 'confirm', malId: 2, userId: 'u' },
      { cacheGet, repo }
    )
    expect(repo.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ animeId: 2, userId: 'u' })
    )
  })

  it('rejects a pick outside the candidates and a confirm without a pick', async () => {
    await expect(
      submitFeedback(
        { token: 't', verdict: 'confirm', malId: 99, userId: 'u' },
        { cacheGet, repo }
      )
    ).rejects.toThrow('not one of the candidates')
    await expect(
      submitFeedback(
        { token: 't', verdict: 'confirm', userId: 'u' },
        { cacheGet, repo }
      )
    ).rejects.toThrow('no result')
    expect(repo.confirm).not.toHaveBeenCalled()
  })

  it('keeps confirming the single result when a malId is sent without candidates', async () => {
    cacheGet.mockResolvedValue({
      ...payload,
      malId: 20,
      candidateMalIds: undefined,
    })
    await submitFeedback(
      { token: 't', verdict: 'confirm', malId: 7, userId: 'u' },
      { cacheGet, repo }
    )
    expect(repo.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ animeId: 20 })
    )
  })
})
