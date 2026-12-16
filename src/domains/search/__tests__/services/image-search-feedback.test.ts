/**
 * Unit tests for the image-search feedback service (S14).
 *
 * @module domains/search/__tests__/services/image-search-feedback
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

const { attachFeedbackToken, submitFeedback, FEEDBACK_TTL_SECONDS } =
  await import('@search/services/image-search/feedback')

const PAYLOAD = {
  sha256: 'b'.repeat(64),
  phash: '5',
  dhash: '6',
  malId: 20,
  layer: 'vision_llm',
  lowInformation: false,
}
const base = (): ImageSearchResult => ({
  layer: 'vision_llm',
  confident: true,
  layersTried: ['vision_llm'],
  results: [{ malId: 20 } as never],
  traceMoe: null,
  detections: [],
  llmHint: null,
})
const hashes = {
  sha256: 'b'.repeat(64),
  variants: [{ label: 'original' as const, phash: 5n, dhash: 6n }],
  lowInformation: false,
}

describe('attachFeedbackToken', () => {
  const cacheSet = vi.fn()
  beforeEach(() => {
    vi.clearAllMocks()
    cacheSet.mockResolvedValue(undefined)
  })

  it('adds an opaque token and stores its payload for one hour', async () => {
    const out = attachFeedbackToken(
      base(),
      { bytes: new Uint8Array([1]) },
      { hashes },
      { cacheSet }
    )
    expect(out.feedbackToken).toMatch(/^[0-9a-f-]{36}$/)
    await vi.waitFor(() => expect(cacheSet).toHaveBeenCalledTimes(1))
    expect(cacheSet).toHaveBeenCalledWith(
      `image-search:feedback:${out.feedbackToken}`,
      PAYLOAD,
      { ttlSeconds: FEEDBACK_TTL_SECONDS }
    )
    expect(FEEDBACK_TTL_SECONDS).toBe(3600)
  })

  it('flags a low-information image in the token payload', async () => {
    attachFeedbackToken(
      base(),
      { bytes: new Uint8Array([1]) },
      { hashes: { ...hashes, lowInformation: true } },
      { cacheSet }
    )
    await vi.waitFor(() =>
      expect(cacheSet).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ lowInformation: true }),
        expect.anything()
      )
    )
  })

  it('keeps URL-only responses untouched', () => {
    const r = base()
    expect(
      attachFeedbackToken(r, { url: 'https://x.test/a.jpg' }, {}, { cacheSet })
    ).toBe(r)
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('issues the token even when the response has no result', async () => {
    const out = attachFeedbackToken(
      { ...base(), layer: 'none', confident: false, results: [] },
      { bytes: new Uint8Array([1]) },
      { hashes },
      { cacheSet }
    )
    expect(out.feedbackToken).toBeDefined()
    await vi.waitFor(() =>
      expect(cacheSet).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ malId: null, layer: 'none' }),
        expect.anything()
      )
    )
  })
})

describe('submitFeedback', () => {
  const cacheGet = vi.fn()
  const repo = {
    confirm: vi.fn(),
    pick: vi.fn(),
    correct: vi.fn(),
    reject: vi.fn(),
    isEligibleAnime: vi.fn(),
  }
  const deps = { cacheGet, repo }
  const vote = {
    sha256: 'b'.repeat(64),
    phash: 5n,
    dhash: 6n,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    cacheGet.mockResolvedValue(PAYLOAD)
    repo.isEligibleAnime.mockResolvedValue(true)
    repo.correct.mockResolvedValue({ activated: false })
  })

  it('fails with a not-found error for a missing or expired token', async () => {
    cacheGet.mockResolvedValue(null)
    await expect(
      submitFeedback({ token: 't', verdict: 'confirm', userId: 'u1' }, deps)
    ).rejects.toMatchObject({ code: 'MEDIA_NOT_FOUND' })
    expect(repo.confirm).not.toHaveBeenCalled()
  })

  it('confirm stores a user_confirmed entry for the returned anime', async () => {
    const out = await submitFeedback(
      { token: 't', verdict: 'confirm', userId: 'u1' },
      deps
    )
    expect(repo.confirm).toHaveBeenCalledWith({
      ...vote,
      animeId: 20,
      userId: 'u1',
    })
    expect(out).toEqual({ verdict: 'confirm', pending: false })
  })

  it('reject disables the automatic entries of the returned anime', async () => {
    const out = await submitFeedback(
      { token: 't', verdict: 'reject', userId: 'u1' },
      deps
    )
    expect(repo.reject).toHaveBeenCalledWith({
      ...vote,
      animeId: 20,
      maxPhashDistance: 8,
      maxDhashDistance: 10,
    })
    expect(out).toEqual({ verdict: 'reject', pending: false })
  })

  it('confirm and reject need a returned anime', async () => {
    cacheGet.mockResolvedValue({ ...PAYLOAD, malId: null })
    for (const verdict of ['confirm', 'reject'] as const) {
      await expect(
        submitFeedback({ token: 't', verdict, userId: 'u1' }, deps)
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    }
  })

  it('correct stores a pending correction until a second user agrees', async () => {
    const pending = await submitFeedback(
      { token: 't', verdict: 'correct', malId: 99, userId: 'u1' },
      deps
    )
    expect(repo.correct).toHaveBeenCalledWith({
      ...vote,
      animeId: 99,
      userId: 'u1',
    })
    expect(pending).toEqual({ verdict: 'correct', pending: true })
    repo.correct.mockResolvedValue({ activated: true })
    const active = await submitFeedback(
      { token: 't', verdict: 'correct', malId: 99, userId: 'u2' },
      deps
    )
    expect(active).toEqual({ verdict: 'correct', pending: false })
  })

  it('rejects a correction to a missing or adult anime', async () => {
    repo.isEligibleAnime.mockResolvedValue(false)
    await expect(
      submitFeedback(
        { token: 't', verdict: 'correct', malId: 99, userId: 'u1' },
        deps
      )
    ).rejects.toMatchObject({ code: 'ANIME_NOT_FOUND' })
    expect(repo.correct).not.toHaveBeenCalled()
  })

  it('treats a correction to the returned anime as a confirmation', async () => {
    await submitFeedback(
      { token: 't', verdict: 'correct', malId: 20, userId: 'u1' },
      deps
    )
    expect(repo.confirm).toHaveBeenCalledTimes(1)
    expect(repo.correct).not.toHaveBeenCalled()
  })

  it('never stores a vote for a low-information image', async () => {
    cacheGet.mockResolvedValue({ ...PAYLOAD, lowInformation: true })
    const confirm = await submitFeedback(
      { token: 't', verdict: 'confirm', userId: 'u1' },
      deps
    )
    const same = await submitFeedback(
      { token: 't', verdict: 'correct', malId: 20, userId: 'u1' },
      deps
    )
    const other = await submitFeedback(
      { token: 't', verdict: 'correct', malId: 99, userId: 'u1' },
      deps
    )
    expect(repo.confirm).not.toHaveBeenCalled()
    expect(repo.correct).not.toHaveBeenCalled()
    for (const out of [confirm, same, other]) expect(out.pending).toBe(false)
  })

  it('correct requires a malId', async () => {
    await expect(
      submitFeedback({ token: 't', verdict: 'correct', userId: 'u1' }, deps)
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
  })
})
