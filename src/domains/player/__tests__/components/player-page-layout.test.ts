/**
 * Unit tests for the player page layout helpers.
 *
 * @module domains/player/__tests__/components/player-page-layout
 */
import { buildBreadcrumbTrail } from '@player/components/PlayerPageLayout/helpers'
import { describe, expect, it } from 'vitest'

describe('buildBreadcrumbTrail', () => {
  it('marks the last crumb as the current page and drops its link', () => {
    expect(
      buildBreadcrumbTrail([
        { label: 'Anime', href: '/anime' },
        { label: 'Sousou no Frieren', href: '/anime/52991' },
        { label: 'Episode 7', href: '/anime/52991/episode/7' },
      ])
    ).toEqual([
      { label: 'Anime', href: '/anime', isCurrent: false },
      { label: 'Sousou no Frieren', href: '/anime/52991', isCurrent: false },
      { label: 'Episode 7', href: undefined, isCurrent: true },
    ])
  })

  it('skips crumbs without a label', () => {
    const trail = buildBreadcrumbTrail([
      { label: 'Music', href: '/search/music' },
      { label: '  ' },
      { label: 'Idol' },
    ])
    expect(trail.map(({ label }) => label)).toEqual(['Music', 'Idol'])
  })
})
