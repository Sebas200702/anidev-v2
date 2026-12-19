/**
 * Unit tests for the manga chapter refresher (silent hydration state).
 *
 * @module domains/manga/__tests__/services/manga-refresh
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  markMangaPending: vi.fn(async () => undefined),
  clearMangaPending: vi.fn(async () => undefined),
  isMangaPending: vi.fn(async () => false),
  claimMangaRefreshCooldown: vi.fn(async () => true),
}))
vi.mock('@manga/cache/manga-source-state', () => state)

const client = vi.hoisted(() => ({
  requestChaptersResolve: vi.fn(),
}))
vi.mock('@manga/services/manga-provider-client', () => ({
  mangaProviderClient: client,
}))

const { mangaRefresher, resetMangaRefresher } = await import(
  '@manga/services/manga-refresh'
)

const target = { malId: 13, title: 'One Piece', synonyms: [] as string[] }

beforeEach(() => {
  vi.clearAllMocks()
  resetMangaRefresher()
  state.claimMangaRefreshCooldown.mockResolvedValue(true)
})

describe('mangaRefresher.refresh', () => {
  it('marks pending on start and clears it when the scraper completes', async () => {
    client.requestChaptersResolve.mockResolvedValue({
      resolved: true,
      complete: true,
    })
    const resolved = await mangaRefresher.refresh(target)
    expect(resolved).toBe(true)
    expect(state.markMangaPending).toHaveBeenCalledWith(13)
    expect(state.clearMangaPending).toHaveBeenCalledWith(13)
    expect(client.requestChaptersResolve).toHaveBeenCalledWith({
      ...target,
      forceRefresh: true,
    })
  })

  it('keeps pending while other providers still run', async () => {
    client.requestChaptersResolve.mockResolvedValue({
      resolved: true,
      complete: false,
    })
    await mangaRefresher.refresh(target)
    expect(state.markMangaPending).toHaveBeenCalledTimes(2)
    expect(state.clearMangaPending).not.toHaveBeenCalled()
  })

  it('clears pending and answers false when the client rejects', async () => {
    client.requestChaptersResolve.mockRejectedValue(new Error('boom'))
    expect(await mangaRefresher.refresh(target)).toBe(false)
    expect(state.clearMangaPending).toHaveBeenCalledWith(13)
  })

  it('coalesces concurrent refreshes of one manga', async () => {
    client.requestChaptersResolve.mockResolvedValue({
      resolved: true,
      complete: true,
    })
    await Promise.all([
      mangaRefresher.refresh(target),
      mangaRefresher.refresh(target),
    ])
    expect(client.requestChaptersResolve).toHaveBeenCalledTimes(1)
  })
})

describe('mangaRefresher.refreshInBackground', () => {
  it('skips the scraper while the cooldown is held', async () => {
    state.claimMangaRefreshCooldown.mockResolvedValue(false)
    expect(await mangaRefresher.refreshInBackground(target)).toBe(false)
    expect(client.requestChaptersResolve).not.toHaveBeenCalled()
  })

  it('refreshes once the cooldown is claimed', async () => {
    client.requestChaptersResolve.mockResolvedValue({
      resolved: true,
      complete: true,
    })
    expect(await mangaRefresher.refreshInBackground(target)).toBe(true)
  })
})
