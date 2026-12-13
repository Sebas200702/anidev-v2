/**
 * Tests for the manga chapter list: rows, keyboard model and markup.
 *
 * @module domains/player/__tests__/components/manga-chapter-list
 */
import {
  MangaChapterList,
  getChapterRows,
  moveChapterFocus,
} from '@player/components/MangaChapterList'
import type { MangaChapterInfo } from '@player/manga-sources'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const chapters: MangaChapterInfo[] = [4, 1, 3, 2].map((number) => ({
  chapterId: `c${number}`,
  number,
  language: 'en',
  title: number === 2 ? 'The dawn' : null,
  pageCount: null,
}))

const render = (list = chapters, current = 'c3') =>
  renderToStaticMarkup(
    <MangaChapterList
      chapters={list}
      currentChapterId={current}
      onPick={vi.fn()}
      onClose={vi.fn()}
    />
  )

describe('getChapterRows', () => {
  it('sorts newest first and marks read, current and unread', () => {
    const rows = getChapterRows(chapters, 'c3')
    expect(rows.map((row) => row.state)).toEqual([
      'unread',
      'current',
      'read',
      'read',
    ])
    expect(rows.map((row) => row.label)).toEqual([
      'Chapter 4',
      'Chapter 3',
      'Chapter 2',
      'Chapter 1',
    ])
  })

  it('treats an unknown current chapter as nothing read', () => {
    const rows = getChapterRows(chapters, 'gone')
    expect(rows.every((row) => row.state === 'unread')).toBe(true)
  })
})

describe('moveChapterFocus', () => {
  it('clamps arrows, jumps with Home/End and ignores other keys', () => {
    expect(moveChapterFocus(0, 'ArrowUp', 4)).toBe(0)
    expect(moveChapterFocus(3, 'ArrowDown', 4)).toBe(3)
    expect(moveChapterFocus(1, 'ArrowDown', 4)).toBe(2)
    expect(moveChapterFocus(2, 'Home', 4)).toBe(0)
    expect(moveChapterFocus(1, 'End', 4)).toBe(3)
    expect(moveChapterFocus(1, 'a', 4)).toBe(1)
    expect(moveChapterFocus(0, 'ArrowDown', 0)).toBe(0)
  })
})

describe('MangaChapterList markup', () => {
  it('renders a listbox of options with the current one selected', () => {
    const html = render()
    expect(html).toContain('role="listbox"')
    expect(html.match(/role="option"/g)).toHaveLength(4)
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1)
    expect(html).toContain('The dawn')
    expect(html).toContain('Reading')
    expect(html).toContain('Read<')
  })

  it('never names a provider', () => {
    expect(render()).not.toMatch(/weebcentral|mangadex|provider/i)
  })

  it('says so when no chapters are available', () => {
    expect(render([], '')).toContain('No chapters available right now')
  })
})
