import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

import { resetNextChapters } from '@search/components/continue-shelf/next-chapter'
import { mergeContinueItems } from '@search/components/continue-shelf/merge'
import { resolveLocalItems } from '@search/components/continue-shelf/resolve'

const json = (body: unknown, status = 200) =>
  Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  )

const NEXT_URL = '/api/manga/7/chapters/9/next'

const fetchWith = (next: () => Promise<Response>) =>
  vi.fn((url: string) => {
    if (url === '/api/manga/7') return json({ data: { title: 'Seven' } })
    if (url === NEXT_URL) return next()
    return json({}, 404)
  })

const entry = (page: number, pageCount = 100) => ({
  mangaId: 7,
  source: 'api',
  chapterId: '9',
  chapterNumber: 2,
  page,
  pageCount,
  updatedAt: 1_700_000_000_000,
})

const shelf = async (
  page: number,
  next: () => Promise<Response> = () => json({ data: { id: 10, number: 3 } }),
  pageCount = 100
) => {
  const fetchImpl = fetchWith(next)
  const items = await resolveLocalItems(
    { anime: [], manga: [entry(page, pageCount)] },
    fetchImpl
  )
  return { items: mergeContinueItems(items, 20), fetchImpl }
}

beforeEach(() => resetNextChapters())

describe('continue shelf after a chapter is finished', () => {
  it.each([
    ['the last page (100 %)', 99],
    ['95 % of the pages', 94],
  ])('offers the next chapter at page 0 on %s', async (_label, page) => {
    const { items } = await shelf(page)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      kind: 'manga',
      chapterId: '10',
      chapterNumber: 3,
      page: 0,
      source: 'api',
      href: '/manga/7/chapter/10',
    })
    expect(items[0]).toMatchObject({
      pageImageUrl: expect.stringContaining('chapter=10'),
    })
  })

  it('keeps the same chapter just below the finished share', async () => {
    const { items, fetchImpl } = await shelf(93)
    expect(items[0]).toMatchObject({ chapterId: '9', page: 93 })
    expect(fetchImpl).not.toHaveBeenCalledWith(NEXT_URL)
  })

  it('asks for the next chapter once per finished title', async () => {
    const { fetchImpl } = await shelf(99)
    expect(
      fetchImpl.mock.calls.filter(([url]) => url === NEXT_URL)
    ).toHaveLength(1)
  })

  it('drops the title when the finished chapter was the last one', async () => {
    expect((await shelf(99, () => json({ data: null }))).items).toEqual([])
  })

  it.each([
    ['answers an error', () => json({}, 503)],
    ['cannot be reached', () => Promise.reject(new Error('offline'))],
  ])('drops the title when the chapter list %s', async (_label, next) => {
    expect((await shelf(99, next)).items).toEqual([])
  })
})
