import {
  describeVolumeRange,
  groupChaptersByVolume,
  paginateVolumeGroups,
} from '@manga/utils/manga-chapter-volumes'
import { describe, expect, it } from 'vitest'

const chapter = (number: number, volume: number | null = null) => ({
  id: number,
  number,
  volume,
})

/** Newest first, as the service lists them. */
const chapters = [
  chapter(8),
  chapter(7, 3),
  chapter(6, 3),
  chapter(5.5),
  chapter(5, 2),
  chapter(4, 2),
]

describe('groupChaptersByVolume', () => {
  it('names the tail without a volume and the gaps between volumes', () => {
    expect(
      groupChaptersByVolume(chapters).map((group) => [
        group.name,
        group.chapters.map(({ number }) => number),
      ])
    ).toEqual([
      ['Not in a volume yet', [8]],
      ['Volume 3', [7, 6]],
      ['No volume listed', [5.5]],
      ['Volume 2', [5, 4]],
    ])
  })

  it('keeps a work with no volume data in one group', () => {
    const flat = Array.from({ length: 150 }, (_, i) => chapter(150 - i))
    expect(groupChaptersByVolume(flat)).toHaveLength(1)
  })
})

describe('describeVolumeRange', () => {
  it('gives the chapter span, or the single chapter', () => {
    const [tail, third] =
      groupChaptersByVolume(chapters).map(describeVolumeRange)
    expect([tail, third]).toEqual(['Chapter 8', 'Chapters 6 to 7'])
  })
})

describe('paginateVolumeGroups', () => {
  const many = groupChaptersByVolume(
    Array.from({ length: 260 }, (_, i) => {
      const number = 260 - i
      return chapter(number, Math.ceil(number / 10))
    })
  )

  const numbers = (page: ReturnType<typeof paginateVolumeGroups>) =>
    page.groups.flatMap(({ chapters }) => chapters.map(({ number }) => number))

  it('gives each page exactly 24 chapters, splitting a volume', () => {
    const page = paginateVolumeGroups(many, { page: 1 })
    expect(page.pageCount).toBe(11)
    expect(numbers(page)).toHaveLength(24)
    expect(page.groups.at(-1)?.name).toBe('Volume 24')
    expect(page.groups.at(-1)?.chapters).toHaveLength(4)
    expect(page.groups.at(-1)?.whole).toHaveLength(10)
    expect(paginateVolumeGroups(many, { page: 2 }).groups[0]?.key).toBe(
      page.groups.at(-1)?.key
    )
  })

  it('starts oldest-first at volume 1, ascending', () => {
    const page = paginateVolumeGroups(many, { order: 'oldest' })
    expect([page.page, page.groups[0]?.name]).toEqual([1, 'Volume 1'])
    expect(numbers(page).slice(0, 3)).toEqual([1, 2, 3])
  })

  it('clamps the page and survives an empty list', () => {
    expect(paginateVolumeGroups(many, { page: 99 }).page).toBe(11)
    expect(paginateVolumeGroups([], {})).toEqual({
      groups: [],
      page: 1,
      pageCount: 1,
    })
  })
})
