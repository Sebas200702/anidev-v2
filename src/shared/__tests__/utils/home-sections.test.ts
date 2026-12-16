/**
 * Tests for {@link arrangeHomeSections}.
 *
 * @module shared/__tests__/utils/home-sections
 */
import { arrangeHomeSections } from '@utils/home-sections'
import { describe, expect, it } from 'vitest'

const sections = [
  { id: 'anime-1', group: 'shelf' },
  { id: 'anime-2', group: 'shelf' },
  { id: 'manga', group: 'shelf' },
  { id: 'music', group: 'shelf' },
  { id: 'spotlight', group: 'feature' },
  { id: 'banner', group: 'feature' },
  { id: 'trending', group: 'dossier' },
]

describe('arrangeHomeSections', () => {
  it('keeps every section exactly once', () => {
    const result = arrangeHomeSections(sections, () => 0.42)

    expect(result.map((s) => s.id).sort()).toEqual(
      sections.map((s) => s.id).sort()
    )
  })

  it('opens with a shelf so the page starts with cards', () => {
    for (const value of [0, 0.3, 0.6, 0.99]) {
      expect(arrangeHomeSections(sections, () => value)[0].group).toBe('shelf')
    }
  })

  it('never places two non-shelf sections next to each other', () => {
    for (const value of [0, 0.2, 0.5, 0.8, 0.99]) {
      const groups = arrangeHomeSections(sections, () => value).map(
        (s) => s.group
      )
      groups.forEach((group, index) => {
        if (index > 0 && group !== 'shelf') {
          expect(groups[index - 1]).toBe('shelf')
        }
      })
    }
  })

  it('varies the order with the random source', () => {
    const ids = (value: number) =>
      arrangeHomeSections(sections, () => value)
        .map((s) => s.id)
        .join()

    expect(ids(0)).not.toBe(ids(0.99))
  })
})
