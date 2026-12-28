import { describe, expect, it } from 'vitest'
import {
  getCompactTimelineMeta,
  toWatchOrderSteps,
} from '@anime/components/anime-timeline-summary/helpers'
import {
  getBranchKindLabel,
  groupTimelineByAnchor,
  toOrderListEntries,
} from '@anime/components/anime-timeline/helpers'
import type {
  AnimeTimeline,
  AnimeTimelineBranch,
  AnimeWatchOrderEntry,
} from '@anime/types'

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

describe('toWatchOrderSteps', () => {
  const timeline = (
    path: AnimeWatchOrderEntry[],
    branches: AnimeTimelineBranch[]
  ) => ({ main: path, branches }) as unknown as AnimeTimeline

  it('draws the main path only, numbered plainly, with year meta', () => {
    const steps = toWatchOrderSteps(timeline(main(3, 2), [branch(99, 10)]))
    expect(steps.map((step) => step.position)).toEqual([1, 2, 3])
    expect(steps.map((step) => step.label)).toEqual([
      undefined,
      undefined,
      undefined,
    ])
    expect(steps[0].meta).toBe('TV · 2011 · 12 EP')
    expect(steps.map((step) => step.isCurrent)).toEqual([false, true, false])
  })

  it('adds the branches when the main path alone cannot make a path', () => {
    const steps = toWatchOrderSteps(
      timeline(main(1, 1), [branch(99, 10), branch(98, 10, 'alternative')])
    )
    expect(steps.map((step) => step.position)).toEqual([1, 2, 3])
    expect(steps[1].meta).toBe('Side story · TV · 2011 · 12 EP')
    expect(steps[2].meta).toBe('Alternative · TV · 2011 · 12 EP')
    expect(steps[1].isCurrent).toBe(false)
  })

  it('is empty without titles', () => {
    expect(toWatchOrderSteps(timeline([], []))).toEqual([])
  })
})

describe('toOrderListEntries', () => {
  it('splits the premiere and files the branches under their title', () => {
    const [first, second] = toOrderListEntries({
      main: [
        entry(1, { premiered: 'Fall 2023', episodes: 28, isCurrent: true }),
        entry(2, { premiered: null, episodes: null, type: null }),
      ],
      branches: [branch(99, 10)],
    } as unknown as AnimeTimeline)

    expect(first).toMatchObject({
      year: '2023',
      season: 'Fall',
      type: 'TV',
      count: '28 EP',
      isCurrent: true,
    })
    expect(first.side?.[0].meta).toBe('Side story · TV · Fall 2011 · 12 EP')
    expect(second).toMatchObject({ isCurrent: false, side: [] })
    expect([second.year, second.season, second.count, second.type]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ])
  })
})
