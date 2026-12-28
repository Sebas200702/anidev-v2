import { describe, expect, it } from 'vitest'
import {
  animeCharactersFixture,
  animeEpisodesFixture,
  animeFullFixture,
  animeMediaFixture,
  animeRelatedFixture,
  animeStaffFixture,
  animeTimelineFixture,
} from '@anime/fixtures'
import {
  ANIME_DETAIL_TAB_LABELS,
  buildAnimeTabHref,
  getAvailableTabs,
  hasAnimeTimeline,
  parseAnimeDetailTab,
} from '@anime/utils/anime-detail-tab'

const sections = {
  full: animeFullFixture,
  episodes: animeEpisodesFixture,
  characters: animeCharactersFixture,
  staff: animeStaffFixture,
  media: animeMediaFixture,
  related: animeRelatedFixture,
}

const order = { active: 'release', storyAvailable: false } as const
const ids = (timeline: Parameters<typeof hasAnimeTimeline>[0]) =>
  getAvailableTabs({ ...sections, timeline }).map(({ id }) => id)

describe('timeline tab', () => {
  it('sits right after overview when the timeline has content', () => {
    expect(ids(animeTimelineFixture).slice(0, 2)).toEqual([
      'overview',
      'timeline',
    ])
  })

  it('is hidden when the timeline is empty or missing', () => {
    expect(ids({ main: [], branches: [], order })).not.toContain('timeline')
    expect(ids(undefined)).not.toContain('timeline')
  })

  it('counts a single title with branches as non-empty', () => {
    const [only] = animeTimelineFixture.main
    expect(
      hasAnimeTimeline({
        main: only ? [only] : [],
        branches: animeTimelineFixture.branches,
        order,
      })
    ).toBe(animeTimelineFixture.branches.length > 0)
    expect(
      hasAnimeTimeline({ main: only ? [only] : [], branches: [], order })
    ).toBe(false)
  })

  it('parses and builds the tab URL', () => {
    expect(parseAnimeDetailTab('timeline')).toBe('timeline')
    expect(
      buildAnimeTabHref({ malId: 1, slug: 'bebop', tab: 'timeline' })
    ).toBe('/anime/1/bebop/timeline')
  })
})

describe('Watch order naming', () => {
  it('names the timeline tab "Watch order" and keeps its URL slug', () => {
    expect(ANIME_DETAIL_TAB_LABELS.timeline).toBe('Watch order')
    expect(
      buildAnimeTabHref({ malId: 1, slug: 'bebop', tab: 'timeline' })
    ).toBe('/anime/1/bebop/timeline')
  })
})
