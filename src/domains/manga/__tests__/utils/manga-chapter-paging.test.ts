import { describe, expect, it } from 'vitest'
import {
  buildChapterPageHrefs,
  parseChapterPage,
} from '@manga/utils/manga-chapter-paging'

describe('parseChapterPage', () => {
  it('reads positive integers and ignores the rest', () => {
    expect(parseChapterPage('3')).toBe(3)
    expect(parseChapterPage(null)).toBeUndefined()
    expect(parseChapterPage('abc')).toBeUndefined()
    expect(parseChapterPage('-2')).toBeUndefined()
    expect(parseChapterPage('2.5')).toBeUndefined()
  })
})

describe('buildChapterPageHrefs', () => {
  it('links every page on the chapters tab, page 1 without the param', () => {
    expect(buildChapterPageHrefs('/manga/2/berserk/chapters', 3)).toEqual([
      '/manga/2/berserk/chapters#chapters',
      '/manga/2/berserk/chapters?chapters=2#chapters',
      '/manga/2/berserk/chapters?chapters=3#chapters',
    ])
  })

  it('keeps the language on every link', () => {
    expect(buildChapterPageHrefs('/manga/2/x/chapters', 2, 'pt-BR')).toEqual([
      '/manga/2/x/chapters?lang=pt-BR#chapters',
      '/manga/2/x/chapters?lang=pt-BR&chapters=2#chapters',
    ])
  })

  it('names every page, the first included, when oldest-first', () => {
    expect(
      buildChapterPageHrefs('/manga/2/x/chapters', 2, undefined, 'oldest')
    ).toEqual([
      '/manga/2/x/chapters?order=oldest&chapters=1#chapters',
      '/manga/2/x/chapters?order=oldest&chapters=2#chapters',
    ])
  })
})
