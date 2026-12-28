/**
 * Reading order tab, its full list on the shared timeline, the Overview link
 * and the page sections of the manga detail page.
 *
 * @module domains/manga/__tests__/components/manga-page-order
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@manga/services/manga-page', () => ({ mangaPageService: {} }))
vi.mock('@anime/components/anime-info-aside/helpers', () => ({
  formatAiredRange: () => undefined,
}))

import {
  getReadingOrderLink,
  toTimelineEntry,
} from '@manga/components/manga-reading-order/helpers'
import type { MangaPage } from '@manga/services/manga-page'
import {
  MANGA_OVERVIEW_LIMITS,
  MANGA_PAGE_TABS,
} from '@manga/utils/manga-page/constants'
import { getMangaTabs } from '@manga/utils/manga-page/util'

const read = (path: string) =>
  readFileSync(join(process.cwd(), 'src/domains/manga', path), 'utf8')

const step = (position: number) => ({
  malId: position,
  position,
  href: `/manga/${position}/part`,
  title: `Part ${position}`,
  titleEnglish: null,
  imageUrl: '/media/manga/1/cover',
  meta: 'Manga · 2004 · 24 vol',
  isCurrent: position === 2,
})

const page = (readingOrder: ReturnType<typeof step>[]) =>
  ({
    readingOrder,
    characters: [],
    staff: [],
    relatedAnime: [],
    relatedWorks: [],
    media: [],
  }) as unknown as MangaPage

describe('reading order tab', () => {
  it('sits after Overview and appears from two titles on', () => {
    expect(MANGA_PAGE_TABS[1]).toBe('reading-order')
    expect(getMangaTabs(page([step(1), step(2)]))[1]).toEqual({
      id: 'reading-order',
      label: 'Reading order',
      count: undefined,
    })
    expect(getMangaTabs(page([])).map(({ id }) => id)).toEqual([
      'overview',
      'chapters',
    ])
  })

  it('is linked from the Overview row with its size', () => {
    expect(
      getReadingOrderLink('/manga/2/x/reading-order', [step(1), step(2)])
    ).toEqual({
      viewAllHref: '/manga/2/x/reading-order',
      viewAllLabel: 'Full reading order · 2',
    })
    expect(getReadingOrderLink(undefined, [step(1), step(2)])).toEqual({})
  })
})

describe('full reading order', () => {
  it('feeds the shared timeline with the manga facts as its meta line', () => {
    expect(toTimelineEntry(step(2))).toMatchObject({
      position: 2,
      href: '/manga/2/part',
      type: 'Manga · 2004 · 24 vol',
      premiered: null,
      episodes: null,
      smallImageUrl: '/media/manga/1/cover',
      isCurrent: true,
    })
    const list = read(
      'components/manga-reading-order/manga-reading-order.astro'
    )
    expect(list).toContain('anime-timeline/timeline-rail.astro')
    expect(list).toContain('anime-timeline/timeline-main-entry.astro')
  })
})

describe('manga page sections', () => {
  it('shows one row of the cast on Overview', () => {
    expect(MANGA_OVERVIEW_LIMITS.characters).toBe(6)
  })

  it('files the relation under each related card', () => {
    const related = read('components/manga-related/manga-related.astro')
    expect(related.indexOf('<AnimeCard')).toBeLessThan(
      related.indexOf('{label}</span>')
    )
  })

  it('ends without a closing CTA', () => {
    expect(read('components/manga-page/manga-page.astro')).not.toMatch(
      /Cta|closing/
    )
  })
})
