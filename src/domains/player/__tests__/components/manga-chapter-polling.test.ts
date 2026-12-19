// @vitest-environment happy-dom
/**
 * Manga chapter list script: polling of a pending chapter list.
 *
 * @module domains/player/__tests__/components/manga-chapter-polling
 */
import { describe, expect, it, vi } from 'vitest'
import {
  m,
  mount,
  resetChapterScriptEachTest,
} from '@player/__tests__/helpers/manga-chapter-script'

await vi.hoisted(() => import('@player/__tests__/helpers/manga-chapter-script'))

await import('@manga/components/manga-chapter-list/script')

resetChapterScriptEachTest()

describe('pending chapter polling', () => {
  const respond = (body: unknown, ok = true) =>
    vi.fn().mockResolvedValue({ ok, json: async () => ({ data: body }) })

  it('does not poll a settled list', () => {
    vi.useFakeTimers()
    const fetchMock = respond({ chapters: [], pending: false })
    vi.stubGlobal('fetch', fetchMock)
    mount(false)
    vi.advanceTimersByTime(10_000)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('renders the fetched chapters and stops once nothing is pending', async () => {
    vi.useFakeTimers()
    const chapters = [{ id: 1, number: 1, pageCount: null }]
    const fetchMock = respond({ chapters, pending: false })
    vi.stubGlobal('fetch', fetchMock)
    m.findRoot.mockReturnValue({ hero: true })
    const root = mount(true)

    await vi.advanceTimersByTimeAsync(3000)

    expect(fetchMock.mock.calls[0][0]).toBe('/api/manga/7/chapters?lang=es')
    expect(m.renderPage).toHaveBeenCalledWith(root, chapters, 2)
    expect(m.syncReading).toHaveBeenLastCalledWith(root, [[1, 1, 0]])
    expect(m.applyChapters).toHaveBeenCalledWith(
      { hero: true },
      chapters,
      false
    )
    await vi.advanceTimersByTimeAsync(9000)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps polling while pending and after a failed response', async () => {
    vi.useFakeTimers()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({
        ok: true,
        json: async () => ({ data: { chapters: [{ id: 1 }], pending: false } }),
      })
    vi.stubGlobal('fetch', fetchMock)
    m.findRoot.mockReturnValue(null)
    mount(true)

    await vi.advanceTimersByTimeAsync(9000)

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(m.applyChapters).not.toHaveBeenCalled()
  })

  it('stops when the list leaves the document', async () => {
    vi.useFakeTimers()
    const fetchMock = respond({ chapters: [], pending: true })
    vi.stubGlobal('fetch', fetchMock)
    const root = mount(true)
    root.remove()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
