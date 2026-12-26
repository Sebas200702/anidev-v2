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

  it('splits a work with no volume data into blocks of 100', () => {
    const flat = Array.from({ length: 150 }, (_, i) => chapter(150 - i))
    const groups = groupChaptersByVolume(flat)
    expect(groups.map(({ name }) => name)).toEqual([
      'No volume listed',
      'No volume listed',
    ])
    expect(groups.map(({ chapters }) => chapters.length)).toEqual([100, 50])
    expect(new Set(groups.map(({ key }) => key)).size).toBe(2)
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

  it('fills each page with whole volumes until 100 chapters', () => {
    const page = paginateVolumeGroups(many, { page: 1 })
    expect(page.pageCount).toBe(3)
    expect(page.groups).toHaveLength(10)
    expect(page.groups[0]?.name).toBe('Volume 26')
  })

  it('opens oldest-first on the page holding volume 1, ascending', () => {
    const page = paginateVolumeGroups(many, { order: 'oldest' })
    expect([page.page, page.pageCount]).toEqual([3, 3])
    expect(page.groups[0]?.name).toBe('Volume 1')
    expect(page.groups[0]?.chapters[0]?.number).toBe(1)
  })

  it('clamps the page and survives an empty list', () => {
    expect(paginateVolumeGroups(many, { page: 9 }).page).toBe(3)
    expect(paginateVolumeGroups([], {})).toEqual({
      groups: [],
      page: 1,
      pageCount: 1,
    })
  })
})
