/**
 * The reader URL follows the chapter shown, in every page language.
 *
 * @module domains/player/__tests__/services/manga-session/url
 */
import { replaceChapterUrl } from '@player/services/manga-session/url'
import { describe, expect, it, vi } from 'vitest'

const replace = (pathname: string) => {
  const replaceState = vi.fn()
  replaceChapterUrl(
    { mangaId: '1', chapterId: '20', language: 'en' },
    {
      location: { pathname, search: '', hash: '' },
      history: { state: null, replaceState },
    }
  )
  return replaceState.mock.calls[0]?.[2]
}

describe('replaceChapterUrl', () => {
  it('keeps the language prefix of the page', () => {
    expect(replace('/manga/1/chapter/10')).toBe('/manga/1/chapter/20')
    expect(replace('/es/manga/1/chapter/10')).toBe('/es/manga/1/chapter/20')
  })

  it('leaves other pages and catalog chapters alone', () => {
    expect(replace('/es/manga/2/chapter/10')).toBeUndefined()
    expect(replace('/es/manga/1/chapter/n10')).toBeUndefined()
  })
})
