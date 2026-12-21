import { describe, expect, it, vi } from 'vitest'

vi.mock('@settings/utils/sync-mode', () => ({ isAccountSyncOn: () => true }))
vi.mock('@utils/client-session', () => ({ readCachedShell: () => null }))
const ensureSession = vi.hoisted(() => vi.fn(async () => true))
vi.mock('@utils/ensure-session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/ensure-session')>()),
  ensureSession,
}))

import { createMangaProgressSync } from '@player/engines/manga/progress'
import { parseChapterNumber } from '@player/engines/manga/progress/chapter-number'

const record = (updatedAt: number, page = 1) => ({
  mangaId: 13,
  source: 'api',
  chapterId: '42',
  chapterNumber: 3 as number | null,
  page,
  pageCount: 20,
  updatedAt,
})
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const ok = (_url?: string, _init?: RequestInit) =>
  Promise.resolve(new Response(null, { status: 204 }))

describe('createMangaProgressSync', () => {
  it('sends the contract body to the account', async () => {
    const fetchImpl = vi.fn(ok)
    createMangaProgressSync({ fetchImpl, canSync: () => true }).record(
      record(10_000)
    )
    await settle()
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe('/api/user/manga-progress')
    expect(init).toMatchObject({ method: 'PUT', keepalive: false })
    expect(JSON.parse(String(init?.body))).toEqual({
      mangaId: 13,
      source: 'api',
      chapterId: '42',
      chapterNumber: 3,
      page: 1,
      pageCount: 20,
    })
  })

  it('sends nothing when the gate is closed (signed out or sync off)', () => {
    const fetchImpl = vi.fn(ok)
    const sync = createMangaProgressSync({ fetchImpl, canSync: () => false })
    sync.record(record(10_000))
    sync.flush()
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('throttles page changes and flushes the held one with keepalive', async () => {
    const fetchImpl = vi.fn(ok)
    const sync = createMangaProgressSync({ fetchImpl, canSync: () => true })
    sync.record(record(10_000, 1))
    sync.record(record(11_000, 2))
    sync.record(record(12_000, 3))
    await settle()
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    sync.flush()
    expect(fetchImpl).toHaveBeenCalledTimes(2)
    expect(fetchImpl.mock.calls[1][1]).toMatchObject({ keepalive: true })
    expect(JSON.parse(String(fetchImpl.mock.calls[1][1]?.body)).page).toBe(3)
    sync.flush()
    expect(fetchImpl).toHaveBeenCalledTimes(2)
    sync.record(record(16_000, 4))
    await settle()
    expect(fetchImpl).toHaveBeenCalledTimes(3)
  })

  it('survives a failing request and latches off after a 401', async () => {
    const failing = vi.fn(() => Promise.reject(new Error('offline')))
    createMangaProgressSync({
      fetchImpl: failing,
      canSync: () => true,
    }).record(record(10_000))
    await settle()
    const unauthorized = vi.fn(() =>
      Promise.resolve(new Response(null, { status: 401 }))
    )
    createMangaProgressSync({
      fetchImpl: unauthorized,
      canSync: () => true,
    }).record(record(10_000))
    await new Promise((resolve) => setTimeout(resolve, 0))
    const { isSignedIn, resetAuthState } = await import(
      '@player/engines/episode/progress/auth-state'
    )
    expect(isSignedIn()).toBe(false)
    resetAuthState()
  })
})

describe('createMangaProgressSync lazy session', () => {
  it('ensures a session before the write and skips it when none exists', async () => {
    ensureSession.mockClear()
    const fetchImpl = vi.fn(ok)
    const sync = createMangaProgressSync({ fetchImpl, canSync: () => true })
    sync.record(record(10_000))
    await settle()
    expect(ensureSession).toHaveBeenCalledTimes(1)
    expect(fetchImpl).toHaveBeenCalledTimes(1)

    ensureSession.mockResolvedValueOnce(false)
    sync.record(record(30_000, 5))
    await settle()
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })
})

describe('parseChapterNumber', () => {
  it('reads the number of a "Ch. N" label', () => {
    expect(parseChapterNumber('Ch. 12')).toBe(12)
    expect(parseChapterNumber('Ch. 10.5')).toBe(10.5)
    expect(parseChapterNumber('Other')).toBeNull()
    expect(parseChapterNumber(undefined)).toBeNull()
  })
})
