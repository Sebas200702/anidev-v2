import { describe, expect, it } from 'vitest'
import {
  getCompactTimelineMeta,
  getTimelineSpan,
  getTimelineWindow,
  pickSummaryBranches,
} from '@anime/components/anime-timeline-summary/helpers'
import {
  getBranchKindLabel,
  groupTimelineByAnchor,
} from '@anime/components/anime-timeline/helpers'
import type { AnimeTimelineBranch, AnimeWatchOrderEntry } from '@anime/types'

const entry = (
  position: number,
  extra: Partial<AnimeWatchOrderEntry> = {}
): AnimeWatchOrderEntry => ({
  position,
  malId: position * 10,
  title: `T${position}`,
  titleEnglish: null,
  type: 'TV',
  episodes: 12,
  status: null,
  premiered: `Fall ${2010 + position}`,
  smallImageUrl: '',
  href: `/anime/${position * 10}/t${position}`,
  isCurrent: false,
  ...extra,
})

const main = (n: number, current: number) =>
  Array.from({ length: n }, (_, i) =>
    entry(i + 1, { isCurrent: i + 1 === current })
  )

const branch = (
  malId: number,
  anchorMalId: number,
  kind: AnimeTimelineBranch['kind'] = 'side-story',
  members: number | null = null
): AnimeTimelineBranch => {
  const { position: _p, isCurrent: _c, ...rest } = entry(1)
  return { ...rest, malId, title: `B${malId}`, kind, anchorMalId, members }
}

describe('getTimelineWindow', () => {
  it('starts at the current title and takes the next two', () => {
    const rows = getTimelineWindow(main(5, 2))
    expect(rows.map((r) => [r.entry.position, r.role])).toEqual([
      [2, 'current'],
      [3, 'next'],
      [4, 'later'],
    ])
  })

  it('shifts back when the current title is near the end', () => {
    const rows = getTimelineWindow(main(5, 5))
    expect(rows.map((r) => [r.entry.position, r.role])).toEqual([
      [3, 'previous'],
      [4, 'previous'],
      [5, 'current'],
    ])
  })

  it('keeps one title after the current when it is second to last', () => {
    const rows = getTimelineWindow(main(5, 4))
    expect(rows.map((r) => [r.entry.position, r.role])).toEqual([
      [3, 'previous'],
      [4, 'current'],
      [5, 'next'],
    ])
  })

  it('starts at the head when no title is current', () => {
    expect(getTimelineWindow(main(5, 0)).map((r) => r.entry.position)).toEqual([
      1, 2, 3,
    ])
  })

  it('returns every title when fewer than the window size', () => {
    expect(getTimelineWindow(main(2, 1))).toHaveLength(2)
    expect(getTimelineWindow([])).toEqual([])
  })
})

describe('getTimelineSpan', () => {
  it('joins the first and last premiere years', () => {
    expect(getTimelineSpan(main(3, 1))).toBe('2011 – 2013')
  })

  it('collapses a single year and skips undated titles', () => {
    expect(
      getTimelineSpan([
        entry(1, { premiered: '2014' }),
        entry(2, { premiered: null }),
      ])
    ).toBe('2014')
    expect(getTimelineSpan([entry(1, { premiered: null })])).toBeUndefined()
  })
})

describe('getCompactTimelineMeta', () => {
  it('joins type, year only and episodes', () => {
    expect(
      getCompactTimelineMeta(
        entry(1, { type: 'TV', premiered: 'Spring 2020', episodes: 13 })
      )
    ).toBe('TV · 2020 · 13 EP')
  })

  it('omits missing type, year or episodes', () => {
    expect(
      getCompactTimelineMeta(
        entry(1, { type: null, premiered: null, episodes: null })
      )
    ).toBe('')
    expect(
      getCompactTimelineMeta(
        entry(1, { type: 'OVA', premiered: '2017', episodes: null })
      )
    ).toBe('OVA · 2017')
    expect(
      getCompactTimelineMeta(
        entry(1, { type: null, premiered: 'Fall 2011', episodes: 1 })
      )
    ).toBe('2011 · 1 EP')
  })
})

const order = { active: 'release', storyAvailable: false } as const

describe('groupTimelineByAnchor', () => {
  it('attaches each branch to its anchor entry, keeping branch order', () => {
    const groups = groupTimelineByAnchor({
      order,
      main: main(3, 1),
      branches: [branch(1, 20), branch(2, 10), branch(3, 20)],
    })
    expect(groups.map((g) => g.branches.map((b) => b.malId))).toEqual([
      [2],
      [1, 3],
      [],
    ])
  })

  it('keeps branches whose anchor left the chain on the first entry', () => {
    const groups = groupTimelineByAnchor({
      order,
      main: main(2, 1),
      branches: [branch(1, 999)],
    })
    expect(groups[0]?.branches.map((b) => b.malId)).toEqual([1])
  })

  it('returns no groups without a main path', () => {
    expect(
      groupTimelineByAnchor({ main: [], branches: [branch(1, 1)], order })
    ).toEqual([])
  })
})

describe('getBranchKindLabel', () => {
  it('names each kind', () => {
    expect(getBranchKindLabel('side-story')).toBe('Side story')
    expect(getBranchKindLabel('alternative')).toBe('Alternative')
  })
})

describe('pickSummaryBranches', () => {
  it('takes the most popular branches, nulls last, ties in given order', () => {
    const list = [
      branch(1, 10, 'side-story', 152),
      branch(2, 10, 'side-story', null),
      branch(3, 10, 'alternative', 90000),
      branch(4, 10, 'side-story', 152),
      branch(5, 10, 'side-story', 5000),
    ]
    expect(pickSummaryBranches(list).map((b) => b.malId)).toEqual([3, 5, 1])
    expect(pickSummaryBranches(list, 5).map((b) => b.malId)).toEqual([
      3, 5, 1, 4, 2,
    ])
  })

  it('does not mutate the input', () => {
    const list = [
      branch(1, 10, 'side-story', 1),
      branch(2, 10, 'side-story', 9),
    ]
    pickSummaryBranches(list)
    expect(list.map((b) => b.malId)).toEqual([1, 2])
  })
})
