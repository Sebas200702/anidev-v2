import { describe, expect, it } from 'vitest'
import { ANIME_DETAIL_TABS } from '@anime/utils/anime-detail-tab/constants'
import { ARTIST_TABS } from '@music/utils/artist-page-tab/constants'
import { MANGA_PAGE_TABS } from '@manga/utils/manga-page/constants'
import { CHARACTER_PAGE_TABS, PERSON_PAGE_TABS } from '@people/constants'
import { MAGAZINE_PAGE_TABS } from '@producer/utils/magazine-page/constants'
import { STUDIO_PAGE_TABS } from '@producer/utils/studio-page/constants'
import { OG_TAB_LABELS } from '@seo/constants/og-image'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'

const withoutOverview = (tabs: readonly string[]) =>
  tabs.filter((tab) => tab !== 'overview').sort()

describe('OG tab labels', () => {
  it.each([
    ['anime', ANIME_DETAIL_TABS],
    ['manga', MANGA_PAGE_TABS],
    ['character', CHARACTER_PAGE_TABS],
    ['staff', PERSON_PAGE_TABS],
    ['studio', STUDIO_PAGE_TABS],
    ['magazine', MAGAZINE_PAGE_TABS],
    ['artist', ARTIST_TABS],
  ] as const)('covers every %s page tab', (section, tabs) => {
    expect(Object.keys(OG_TAB_LABELS[section]).sort()).toEqual(
      withoutOverview(tabs)
    )
  })
})

describe('getOgTabLabel', () => {
  it('maps a tab to its label', () => {
    expect(getOgTabLabel('anime', 'characters')).toBe(
      'Characters & Voice Actors'
    )
  })

  it('has no label for the overview', () => {
    expect(getOgTabLabel('anime', undefined)).toBeUndefined()
    expect(getOgTabLabel('anime', 'overview')).toBeUndefined()
  })
})

describe('template version', () => {
  it('is v5 since studio logos sit on a plate', async () => {
    const { OG_TEMPLATE_VERSION } = await import('@seo/constants/og-image')
    expect(OG_TEMPLATE_VERSION).toBe('v5')
  })
})
