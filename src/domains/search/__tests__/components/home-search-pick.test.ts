/**
 * Unit tests for the title the home closing CTA shows.
 *
 * @module domains/search/__tests__/components/home-search-pick
 */
import { describe, expect, it } from 'vitest'
import { pickHomeSearchPick } from '@search/components/home-search-cta/pick'
import type { HomeSection } from '@search/services/home-sections'

const feature = (over: Record<string, unknown>) => ({
  malId: 32281,
  title: 'Kimi no Na wa.',
  type: 'Movie',
  year: 2016,
  href: '/anime/32281/kimi-no-na-wa',
  bannerImage: '/media/anime/32281/banner',
  ...over,
})
const section = (group: string, over: Record<string, unknown> = {}) =>
  ({ group, key: group, feature: feature(over) }) as unknown as HomeSection

describe('pickHomeSearchPick', () => {
  it('takes the first featured anime that has a banner', () => {
    const pick = pickHomeSearchPick([
      { group: 'dossier', key: 'd', entries: [] },
      section('spotlight', { bannerImage: '' }),
      section('banner'),
    ])

    expect(pick).toEqual({
      title: 'Kimi no Na wa.',
      meta: 'Movie · 2016',
      href: '/anime/32281/kimi-no-na-wa',
      bannerUrl: '/media/anime/32281/banner',
      posterUrl: '/media/anime/32281/poster/large?source=myanimelist&r=2',
    })
  })

  it('leaves out a fact the catalog lacks', () => {
    const pick = pickHomeSearchPick([section('banner', { type: null })])

    expect(pick?.meta).toBe('2016')
  })

  it('has no title when no section features one', () => {
    expect(pickHomeSearchPick([])).toBeUndefined()
  })
})
