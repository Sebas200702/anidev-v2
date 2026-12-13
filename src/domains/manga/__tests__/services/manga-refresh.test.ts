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
vi.mock('../../cache/manga-source-state', () => state)

const client = vi.hoisted(() => ({
  requestChaptersResolve: vi.fn(),
}))
vi.mock('../../services/manga-provider-client', () => ({
  mangaProviderClient: client,
}))

const { mangaRefresher, resetMangaRefresher } = await import(
  '../../services/manga-refresh'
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
    expect(state.markMangaPending).toHaveBeenCalledWith(13, undefined)
    expect(state.clearMangaPending).toHaveBeenCalledWith(13, undefined)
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
    expect(state.clearMangaPending).toHaveBeenCalledWith(13, undefined)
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

describe('mangaRefresher per language', () => {
  const settled = { resolved: true, complete: true }

  it('scopes pending state and the scraper hint to the language', async () => {
    client.requestChaptersResolve.mockResolvedValue(settled)
    await mangaRefresher.refresh({ ...target, language: 'es' })
    expect(state.markMangaPending).toHaveBeenCalledWith(13, 'es')
    expect(state.clearMangaPending).toHaveBeenCalledWith(13, 'es')
    expect(client.requestChaptersResolve).toHaveBeenCalledWith({
      ...target,
      languages: ['es'],
      forceRefresh: true,
    })
  })

  it('runs different languages of one manga side by side', async () => {
    client.requestChaptersResolve.mockResolvedValue(settled)
    await Promise.all([
      mangaRefresher.refresh({ ...target, language: 'es' }),
      mangaRefresher.refresh({ ...target, language: 'fr' }),
    ])
    expect(client.requestChaptersResolve).toHaveBeenCalledTimes(2)
  })

  it('joins a full refresh instead of starting a language one', async () => {
    client.requestChaptersResolve.mockResolvedValue(settled)
    await Promise.all([
      mangaRefresher.refresh(target),
      mangaRefresher.refresh({ ...target, language: 'es' }),
    ])
    expect(client.requestChaptersResolve).toHaveBeenCalledTimes(1)
  })

  it('claims the cooldown per language', async () => {
    client.requestChaptersResolve.mockResolvedValue(settled)
    await mangaRefresher.refreshInBackground({ ...target, language: 'pt-BR' })
    expect(state.claimMangaRefreshCooldown).toHaveBeenCalledWith(13, 'pt-BR')
  })
})

describe('mangaRefresher.requestMissing', () => {
  it('starts a language resolve without waiting for the scraper', async () => {
    client.requestChaptersResolve.mockReturnValue(new Promise(() => undefined))
    const running = await mangaRefresher.requestMissing({
      ...target,
      language: 'es',
    })
    expect(running).toBe(true)
    expect(state.claimMangaRefreshCooldown).toHaveBeenCalledWith(
      13,
      'es:missing',
      expect.any(Number)
    )
    expect(client.requestChaptersResolve).toHaveBeenCalledTimes(1)
  })

  it('joins a running resolve without touching the cooldown', async () => {
    client.requestChaptersResolve.mockReturnValue(new Promise(() => undefined))
    void mangaRefresher.refresh(target)
    expect(
      await mangaRefresher.requestMissing({ ...target, language: 'es' })
    ).toBe(true)
    expect(state.claimMangaRefreshCooldown).not.toHaveBeenCalled()
  })

  it('answers false while the language cooldown holds', async () => {
    state.claimMangaRefreshCooldown.mockResolvedValue(false)
    expect(
      await mangaRefresher.requestMissing({ ...target, language: 'es' })
    ).toBe(false)
    expect(client.requestChaptersResolve).not.toHaveBeenCalled()
  })
})
