/**
 * Opening a catalog chapter: finds (or waits for) a source by number.
 *
 * @module domains/manga/__tests__/utils/resolve-chapter-number
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  findByNumber: vi.fn(),
  refresh: vi.fn(),
  isMangaPending: vi.fn(),
  claimMangaOpenCooldown: vi.fn(),
}))
vi.mock('@manga/repositories/manga-chapter', () => ({
  mangaChapterRepository: { findByNumber: mocks.findByNumber },
}))
vi.mock('@manga/services/manga-refresh', () => ({
  mangaRefresher: { refresh: mocks.refresh },
}))
vi.mock('@manga/cache/manga-source-state', () => ({
  isMangaPending: mocks.isMangaPending,
  claimMangaOpenCooldown: mocks.claimMangaOpenCooldown,
}))

const { resolveChapterNumber } =
  await import('@manga/utils/resolve-chapter-number')

const open = (language?: string) =>
  resolveChapterNumber({
    target: { malId: 7, title: 'Demo', synonyms: [] },
    number: 3,
    language,
    timeoutMs: 100,
    intervalMs: 1,
  })

beforeEach(() => {
  vi.resetAllMocks()
  mocks.refresh.mockResolvedValue(true)
  mocks.isMangaPending.mockResolvedValue(false)
  mocks.claimMangaOpenCooldown.mockResolvedValue(true)
})

describe('resolveChapterNumber', () => {
  it('opens a stored chapter without asking the providers', async () => {
    mocks.findByNumber.mockResolvedValue([
      { id: 1, language: 'en' },
      { id: 2, language: 'es' },
    ])
    expect(await open('es')).toBe(2)
    expect(await open('es-419')).toBe(2)
    expect(await open('fr')).toBe(1)
    expect(mocks.refresh).not.toHaveBeenCalled()
  })

  it('waits while slower providers still run', async () => {
    mocks.isMangaPending.mockResolvedValue(true)
    mocks.findByNumber
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValue([{ id: 9, language: 'en' }])
    expect(await open()).toBe(9)
  })

  it('gives up once every provider settled without it', async () => {
    mocks.findByNumber.mockResolvedValue([])
    mocks.refresh.mockRejectedValue(new Error('down'))
    expect(await open()).toBeUndefined()
  })

  it('does not search again during the cooldown', async () => {
    mocks.claimMangaOpenCooldown.mockResolvedValue(false)
    mocks.findByNumber.mockResolvedValue([])
    expect(await open()).toBeUndefined()
    expect(mocks.refresh).not.toHaveBeenCalled()
  })

  it('never waits past the timeout', async () => {
    mocks.findByNumber.mockResolvedValue([])
    mocks.refresh.mockReturnValue(new Promise(() => undefined))
    expect(await open()).toBeUndefined()
  })
})
