import { describe, expect, it } from 'vitest'
import { buildOgNav } from '@seo/utils/og-image/nav'

describe('buildOgNav', () => {
  it('lists the anime page tabs in nav order with their labels', () => {
    expect(buildOgNav('anime').map(({ label }) => label)).toEqual([
      'Overview',
      'Timeline',
      'Episodes',
      'Characters',
      'Staff',
      'Music',
      'Media',
      'Related',
    ])
  })

  it('prints the counts the card knows, like the page', () => {
    expect(buildOgNav('staff', { credits: 63, voices: 2 })).toEqual([
      { id: 'overview', label: 'Overview' },
      { id: 'credits', label: 'Credits', count: 63 },
      { id: 'roles', label: 'Roles', count: 2 },
    ])
  })

  it('leaves zero counts out', () => {
    expect(buildOgNav('studio', { anime: 0 })).toEqual([
      { id: 'overview', label: 'Overview' },
      { id: 'anime', label: 'Anime' },
    ])
  })

  it('has no strip for a song', () => {
    expect(buildOgNav('music')).toEqual([])
  })
})
