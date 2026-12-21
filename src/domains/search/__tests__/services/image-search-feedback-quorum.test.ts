/**
 * Unit tests for the 2-user quorum on a multi-anime pick (S20): a pick is
 * pending until a second distinct user picks the same anime.
 *
 * @module domains/search/__tests__/services/image-search-feedback-quorum
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'http://localhost:4321' },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))

const { submitFeedback } = await import(
  '@search/services/image-search/feedback'
)

const multi = {
  sha256: 'b'.repeat(64),
  phash: '5',
  dhash: '6',
  malId: null,
  candidateMalIds: [1, 2],
  layer: 'hash',
  lowInformation: false,
}
const single = { ...multi, malId: 20, candidateMalIds: undefined }

const setup = (payload: object, activated: boolean) => ({
  cacheGet: vi.fn().mockResolvedValue(payload),
  repo: {
    confirm: vi.fn(),
    pick: vi.fn().mockResolvedValue({ activated }),
    correct: vi.fn(),
    reject: vi.fn(),
    isEligibleAnime: vi.fn().mockResolvedValue(true),
  },
})

describe('multi-anime pick quorum', () => {
  it('answers pending while the quorum is not reached', async () => {
    const deps = setup(multi, false)
    await expect(
      submitFeedback(
        { token: 't', verdict: 'confirm', malId: 2, userId: 'u1' },
        deps
      )
    ).resolves.toEqual({ verdict: 'confirm', pending: true })
  })

  it('answers not pending once the repository activated the pick', async () => {
    const deps = setup(multi, true)
    await expect(
      submitFeedback(
        { token: 't', verdict: 'confirm', malId: 2, userId: 'u2' },
        deps
      )
    ).resolves.toEqual({ verdict: 'confirm', pending: false })
  })

  it('keeps a single-result confirm immediate and never pending', async () => {
    const deps = setup(single, false)
    await expect(
      submitFeedback({ token: 't', verdict: 'confirm', userId: 'u1' }, deps)
    ).resolves.toEqual({ verdict: 'confirm', pending: false })
    expect(deps.repo.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ animeId: 20 })
    )
    expect(deps.repo.pick).not.toHaveBeenCalled()
  })
})
