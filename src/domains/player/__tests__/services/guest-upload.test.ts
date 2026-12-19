// @vitest-environment happy-dom
import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  resetGuestUpload,
  uploadGuestProgress,
} from '@player/services/guest-upload'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

const seed = () => {
  localStorage.setItem(
    'anidev:player:progress:guest',
    JSON.stringify({
      '5114:3': { seconds: 120, duration: 1400, updatedAt: 1700000000000 },
    })
  )
  localStorage.setItem(
    'anidev:manga:progress-meta:guest:md:77:ch9',
    JSON.stringify({
      mangaId: 77,
      source: 'md',
      chapterId: 'ch9',
      chapterNumber: 9,
      page: 4,
      pageCount: 20,
      updatedAt: 1700000001000,
    })
  )
  // Another account's data must never be sent.
  localStorage.setItem(
    'anidev:player:progress:user:other',
    JSON.stringify({ '1:1': { seconds: 5, duration: 10, updatedAt: 1 } })
  )
}

describe('uploadGuestProgress', () => {
  beforeEach(() => {
    installMemoryStorage()
    localStorage.clear()
    resetGuestUpload()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('posts the guest progress to import-local with original timestamps', async () => {
    seed()
    const fetcher = vi.fn(async () =>
      json({ data: { imported: { episodes: 1, manga: 1 } } })
    )
    vi.stubGlobal('fetch', fetcher)
    await uploadGuestProgress('anon-1')
    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, init] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('/api/user/import-local')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({
      episodes: [
        {
          animeId: 5114,
          episodeNumber: 3,
          seconds: 120,
          duration: 1400,
          updatedAt: 1700000000000,
        },
      ],
      manga: [
        {
          mangaId: 77,
          source: 'md',
          chapterId: 'ch9',
          chapterNumber: 9,
          page: 4,
          pageCount: 20,
          updatedAt: 1700000001000,
        },
      ],
    })
  })

  it('runs once per anonymous user (done flag) and never on a failure', async () => {
    seed()
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(json({ error: 'x' }, 429))
      .mockResolvedValue(
        json({ data: { imported: { episodes: 1, manga: 1 } } })
      )
    vi.stubGlobal('fetch', fetcher)
    await uploadGuestProgress('anon-1')
    // failed: not retried within the page (no loop)...
    await uploadGuestProgress('anon-1')
    expect(fetcher).toHaveBeenCalledTimes(1)
    // ...but a later page, with no done-flag, tries again
    resetGuestUpload()
    await uploadGuestProgress('anon-1')
    expect(fetcher).toHaveBeenCalledTimes(2)
    await uploadGuestProgress('anon-1')
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(localStorage.getItem('anidev:guest-upload:v1:anon-1')).toBe('1')
  })

  it('marks done without a request when there is nothing local', async () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    await uploadGuestProgress('anon-2')
    await uploadGuestProgress('anon-2')
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('bounds each list to 200 newest entries', async () => {
    const map: Record<string, unknown> = {}
    for (let i = 1; i <= 250; i++)
      map[`1:${i}`] = { seconds: 1, duration: 2, updatedAt: i }
    localStorage.setItem('anidev:player:progress:guest', JSON.stringify(map))
    const fetcher = vi.fn(async () => json({ data: {} }))
    vi.stubGlobal('fetch', fetcher)
    await uploadGuestProgress('anon-3')
    const body = JSON.parse(
      (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as string
    )
    expect(body.episodes).toHaveLength(200)
    expect(
      Math.min(...body.episodes.map((e: { updatedAt: number }) => e.updatedAt))
    ).toBe(51)
  })
})
